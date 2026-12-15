import type { Source } from "./celestrak.js";

/**
 * Where the Moon and the spacecraft at L1 and L2 are, from JPL's Horizons system. Like the rest,
 * this is used by a scheduled job and by `pnpm snapshot`.
 *
 * Horizons asks for one request at a time (https://ssd-api.jpl.nasa.gov/doc/horizons.html).
 */

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

interface Target {
  /** The number Horizons knows it by. */
  id: number;
  name: string;
}

/** The app needs these. Any of the others can go missing once its mission ends. */
const REQUIRED = new Set(["Moon", "Webb"]);

const TARGETS: Target[] = [
  { id: 301, name: "Moon" },
  // At L2
  { id: -170, name: "Webb" },
  { id: -211, name: "Roman" },
  { id: -680, name: "Euclid" },
  // At L1
  { id: -21, name: "SOHO" },
  { id: -92, name: "ACE" },
  { id: -8, name: "Wind" },
  { id: -78, name: "DSCOVR" },
  { id: -156, name: "Aditya-L1" },
  { id: -43, name: "IMAP" },
  { id: -171, name: "Carruthers" },
  { id: -231, name: "SOLAR-1" },
];

/**
 * The clock goes 30 days either way, and paths show the last six months: once round L1 or L2. The
 * few extra days are for when this job stops for a while.
 */
const DAYS_BEFORE = 30 + 180;
const DAYS_AFTER = 30 + 10;

/** One body's positions, a day apart. */
interface Track extends Target {
  start: string;
  /** x, y, z in km from Earth's centre, then velocity in km a day. */
  states: number[][];
}

export const deepSpace: Source = {
  minAge: 20 * HOUR,
  build: async () => {
    const now = new Date();
    const today = Math.floor(now.getTime() / DAY) * DAY;
    const tracks: Track[] = [];
    for (const target of TARGETS) {
      const track = await readTrack(target, today - DAYS_BEFORE * DAY, today + DAYS_AFTER * DAY);
      if (track) tracks.push(track);
      else if (REQUIRED.has(target.name)) throw new Error(`No positions for ${target.name}`);
      else console.warn(`No positions for ${target.name}, so it's left out.`);
    }
    return `${JSON.stringify({ fetchedAt: now.toISOString(), bodies: tracks })}\n`;
  },
};

/** Positions between two midnights, or as many of those days as Horizons has. */
async function readTrack(target: Target, from: number, to: number): Promise<Track | undefined> {
  let [start, stop] = [from, to];
  // Once for each end that might need trimming, and once more for the answer.
  for (let attempt = 0; attempt < 3 && start < stop; attempt++) {
    const answer = await download(target.id, start, stop);
    const limit = readLimit(answer);
    if (!limit) return { ...target, ...readStates(answer, start, stop) };
    if (limit.side === "after") stop = Math.min(stop - DAY, limit.day);
    else start = Math.max(start + DAY, limit.day);
  }
  return undefined;
}

async function download(id: number, start: number, stop: number): Promise<string> {
  const url = new URL("https://ssd.jpl.nasa.gov/api/horizons.api");
  const options = {
    COMMAND: String(id),
    OBJ_DATA: "NO",
    EPHEM_TYPE: "VECTORS",
    // From Earth's centre, along the axes of the fixed stars.
    CENTER: "500@399",
    REF_PLANE: "FRAME",
    START_TIME: new Date(start).toISOString().slice(0, 10),
    STOP_TIME: new Date(stop).toISOString().slice(0, 10),
    STEP_SIZE: "1 d",
    TIME_TYPE: "UT",
    VEC_TABLE: "2",
    OUT_UNITS: "KM-D",
    CSV_FORMAT: "YES",
  };
  url.searchParams.set("format", "text");
  for (const [name, value] of Object.entries(options)) url.searchParams.set(name, `'${value}'`);

  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(12_000) });
  const body = await response.text();
  if (response.status !== 200) {
    throw new Error(`Horizons answered ${response.status} for ${id}: ${body.slice(0, 300)}`);
  }
  return body;
}

/**
 * The first or last whole day Horizons has, when an answer says that's the problem:
 * No ephemeris for target "ACE (spacecraft)" after A.D. 2027-JAN-07 00:01:09.1841 TDB
 */
export function readLimit(answer: string): { side: "after" | "prior to"; day: number } | undefined {
  const match = /No ephemeris for target .* (after|prior to) A\.D\. (\d{4}-\w{3}-\d\d)/.exec(
    answer,
  );
  if (!match) return undefined;
  const side = match[1] as "after" | "prior to";
  const day = Date.parse(`${match[2]} UTC`);
  if (Number.isNaN(day)) throw new Error(`Can't read the date in: ${match[0]}`);
  // Horizons counts in a time scale about a minute ahead, so the day itself is too close to call.
  return { side, day: side === "after" ? day - DAY : day + DAY };
}

/** Reads the table in an answer, or throws if it doesn't cover every day asked for. */
export function readStates(
  answer: string,
  start: number,
  stop: number,
): { start: string; states: number[][] } {
  const table = /\$\$SOE\s([\s\S]*?)\$\$EOE/.exec(answer)?.[1];
  if (!table) throw new Error(`No positions in: ${answer.slice(-300)}`);
  const lines = table.split("\n").filter((line) => line.trim());
  const states = lines.map((line, day) => {
    const [julianDay, , ...cells] = line.split(",");
    const time = (Number(julianDay) - 2_440_587.5) * DAY;
    if (Math.abs(time - (start + day * DAY)) > 1000) {
      throw new Error(`Horizons skipped a day: ${line}`);
    }
    const state = cells.slice(0, 6).map((cell) => (cell.trim() ? Math.round(Number(cell)) : NaN));
    if (state.length !== 6 || state.some(Number.isNaN)) throw new Error(`Can't read: ${line}`);
    return state;
  });
  const days = Math.round((stop - start) / DAY) + 1;
  if (states.length !== days) throw new Error(`${states.length} days instead of ${days}`);
  return { start: new Date(start).toISOString(), states };
}
