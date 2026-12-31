import type { Source } from "./celestrak.js";

/**
 * Where the Moon, the spacecraft orbiting it, and those at L1 and L2 are, from JPL's Horizons system.
 * Like the rest, this is used by scheduled jobs and by `pnpm snapshot`.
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

/** One that goes round Earth fast enough to need more than a position a day. */
interface CloseTarget extends Target {
  /** Hours between positions. */
  step: number;
  /** How far back its path needs to go. */
  daysBefore: number;
}

/** The app needs these. Any of the others can go missing once its mission ends. */
const REQUIRED = new Set(["Moon", "Webb"]);

const TARGETS: (Target | CloseTarget)[] = [
  { id: 301, name: "Moon" },
  // In a high orbit round Earth, which takes 13.7 days. A day apart, the curve between positions
  // misses its path by up to 5,000 km as it passes closest to Earth; six hours apart, by 35 km.
  { id: -95, name: "TESS", step: 6, daysBefore: 31 },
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

/** What to ask for, and how to write it down. */
interface Table {
  /** The body to measure from, as Horizons calls it. */
  centre: string;
  /** Hours between positions. */
  step: number;
  units: "KM-D" | "KM-S";
  /** Turns a position and velocity into numbers worth keeping. */
  keep: (state: number[]) => number[];
}

/** Whole kilometres, and kilometres a day, from Earth's centre. */
const FROM_EARTH: Table = {
  centre: "500@399",
  step: 24,
  units: "KM-D",
  keep: (state) => state.map(Math.round),
};

/**
 * Whole kilometres, and tenths of a metre a second, from the Moon's centre. A low orbit takes about
 * two hours, so the app works out the way between these from how orbits work.
 */
const FROM_MOON: Table = {
  centre: "500@301",
  step: 2,
  units: "KM-S",
  keep: (state) => state.map((value, i) => Math.round(i < 3 ? value : value * 10_000)),
};

/** One body's positions, evenly spaced. */
interface Track extends Target {
  /** Hours between positions, if not 24. */
  step?: number;
  start: string;
  /** x, y and z, then velocity. The table they came from says what they're measured in. */
  states: number[][];
}

/** What's orbiting the Moon. Any of these can go missing once its mission ends. */
const ORBITERS: Target[] = [
  { id: -85, name: "LRO" },
  { id: -155, name: "Danuri" },
  { id: -152, name: "Chandrayaan-2" },
  { id: -192, name: "ARTEMIS-P1" },
  { id: -193, name: "ARTEMIS-P2" },
];

export const moon: Source = {
  minAge: 20 * HOUR,
  build: async () => {
    const now = new Date();
    const today = Math.floor(now.getTime() / DAY) * DAY;
    const tracks: Track[] = [];
    for (const target of ORBITERS) {
      // A day more than the clock goes back, and some to spare for when this job stops.
      const [from, to] = [today - 31 * DAY, today + DAYS_AFTER * DAY];
      const track = await readTrack(target, from, to, FROM_MOON);
      if (track) tracks.push(track);
      else console.warn(`No positions for ${target.name}, so it's left out.`);
    }
    if (tracks.length === 0) throw new Error("No positions for anything orbiting the Moon");
    const file = { fetchedAt: now.toISOString(), step: FROM_MOON.step, bodies: tracks };
    return `${JSON.stringify(file)}\n`;
  },
};

export const deepSpace: Source = {
  minAge: 20 * HOUR,
  build: async () => {
    const now = new Date();
    const today = Math.floor(now.getTime() / DAY) * DAY;
    const tracks: Track[] = [];
    for (const target of TARGETS) {
      const close = "step" in target ? target : undefined;
      const from = today - (close?.daysBefore ?? DAYS_BEFORE) * DAY;
      const table = close ? { ...FROM_EARTH, step: close.step } : FROM_EARTH;
      const track = await readTrack(
        { id: target.id, name: target.name },
        from,
        today + DAYS_AFTER * DAY,
        table,
      );
      if (track) tracks.push(close ? { ...track, step: close.step } : track);
      else if (REQUIRED.has(target.name)) throw new Error(`No positions for ${target.name}`);
      else console.warn(`No positions for ${target.name}, so it's left out.`);
    }
    return `${JSON.stringify({ fetchedAt: now.toISOString(), bodies: tracks })}\n`;
  },
};

/** Positions between two midnights, or as many of those days as Horizons has. */
async function readTrack(
  target: Target,
  from: number,
  to: number,
  table = FROM_EARTH,
): Promise<Track | undefined> {
  let [start, stop] = [from, to];
  // Once for each end that might need trimming, and once more for the answer.
  for (let attempt = 0; attempt < 3 && start < stop; attempt++) {
    const answer = await download(target.id, start, stop, table);
    const limit = readLimit(answer);
    if (!limit) return { ...target, ...readStates(answer, start, stop, table) };
    if (limit.side === "after") stop = Math.min(stop - DAY, limit.day);
    else start = Math.max(start + DAY, limit.day);
  }
  return undefined;
}

async function download(
  id: number,
  start: number,
  stop: number,
  { centre, step, units }: Table,
): Promise<string> {
  const url = new URL("https://ssd.jpl.nasa.gov/api/horizons.api");
  const options = {
    COMMAND: String(id),
    OBJ_DATA: "NO",
    EPHEM_TYPE: "VECTORS",
    CENTER: centre,
    // Along the axes of the fixed stars.
    REF_PLANE: "FRAME",
    START_TIME: new Date(start).toISOString().slice(0, 10),
    STOP_TIME: new Date(stop).toISOString().slice(0, 10),
    STEP_SIZE: `${step} h`,
    TIME_TYPE: "UT",
    VEC_TABLE: "2",
    OUT_UNITS: units,
    CSV_FORMAT: "YES",
  };
  url.searchParams.set("format", "text");
  for (const [name, value] of Object.entries(options)) url.searchParams.set(name, `'${value}'`);

  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(20_000) });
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

/** Reads the table in an answer, or throws if it doesn't cover all the time asked for. */
export function readStates(
  answer: string,
  start: number,
  stop: number,
  { step, keep } = FROM_EARTH,
): { start: string; states: number[][] } {
  const table = /\$\$SOE\s([\s\S]*?)\$\$EOE/.exec(answer)?.[1];
  if (!table) throw new Error(`No positions in: ${answer.slice(-300)}`);
  const lines = table.split("\n").filter((line) => line.trim());
  const states = lines.map((line, index) => {
    const [julianDay, , ...cells] = line.split(",");
    const time = (Number(julianDay) - 2_440_587.5) * DAY;
    if (Math.abs(time - (start + index * step * HOUR)) > 1000) {
      throw new Error(`Horizons skipped one: ${line}`);
    }
    const state = cells.slice(0, 6).map((cell) => (cell.trim() ? Number(cell) : NaN));
    if (state.length !== 6 || state.some(Number.isNaN)) throw new Error(`Can't read: ${line}`);
    return keep(state);
  });
  const expected = Math.round((stop - start) / (step * HOUR)) + 1;
  if (states.length !== expected) {
    throw new Error(`${states.length} positions instead of ${expected}`);
  }
  return { start: new Date(start).toISOString(), states };
}
