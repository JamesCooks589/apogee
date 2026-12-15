import type { Source } from "./celestrak.js";

/**
 * Where the Moon and the telescopes at L2 are, from JPL's Horizons system. Like the rest, this is
 * used by a scheduled job and by `pnpm snapshot`.
 *
 * Horizons asks for one request at a time (https://ssd-api.jpl.nasa.gov/doc/horizons.html).
 */

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** What to track, with the numbers Horizons knows them by. */
const BODIES = [
  { id: 301, name: "Moon" },
  { id: -170, name: "Webb" },
  { id: -211, name: "Roman" },
  { id: -680, name: "Euclid" },
];

/**
 * The clock goes 30 days either way, plus a few in case this job stops for a while. Ahead, there's
 * also enough to draw a whole loop around L2, which takes about six months.
 */
const DAYS_BEFORE = 35;
const DAYS_AFTER = 225;

export const deepSpace: Source = {
  minAge: 20 * HOUR,
  build: async () => {
    const now = new Date();
    const start = new Date(Math.floor(now.getTime() / DAY - DAYS_BEFORE) * DAY);
    const stop = new Date(start.getTime() + (DAYS_BEFORE + DAYS_AFTER) * DAY);
    const answers: string[] = [];
    for (const { id } of BODIES) answers.push(await download(id, start, stop));
    return packDeepSpace(answers, start, now);
  },
};

async function download(id: number, start: Date, stop: Date): Promise<string> {
  const url = new URL("https://ssd.jpl.nasa.gov/api/horizons.api");
  const options = {
    COMMAND: String(id),
    OBJ_DATA: "NO",
    EPHEM_TYPE: "VECTORS",
    // From Earth's centre, along the axes of the fixed stars.
    CENTER: "500@399",
    REF_PLANE: "FRAME",
    START_TIME: start.toISOString().slice(0, 10),
    STOP_TIME: stop.toISOString().slice(0, 10),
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

/** Turns one answer per body into the app's JSON, or throws if they don't look right. */
export function packDeepSpace(
  answers: string[],
  start: Date,
  fetchedAt: Date,
  days = DAYS_BEFORE + DAYS_AFTER,
): string {
  const bodies = BODIES.map(({ id, name }, index) => {
    const states = readStates(answers[index] ?? "", start);
    // Its path might not be known this far ahead, and then Horizons only explains why.
    if (states.length !== days + 1) throw new Error(`${states.length} positions for ${name}`);
    return { id, name, states };
  });
  return `${JSON.stringify({ fetchedAt: fetchedAt.toISOString(), start: start.toISOString(), bodies })}\n`;
}

/** Position in km and velocity in km a day, for midnight on each day. */
function readStates(answer: string, start: Date): number[][] {
  const table = /\$\$SOE\s([\s\S]*?)\$\$EOE/.exec(answer)?.[1] ?? "";
  const lines = table.split("\n").filter((line) => line.trim());
  return lines.map((line, day) => {
    const [julianDay, , ...cells] = line.split(",");
    const time = (Number(julianDay) - 2_440_587.5) * DAY;
    if (Math.abs(time - (start.getTime() + day * DAY)) > 1000) {
      throw new Error(`Horizons skipped a day: ${line}`);
    }
    const state = cells.slice(0, 6).map((cell) => (cell.trim() ? Math.round(Number(cell)) : NaN));
    if (state.length !== 6 || state.some(Number.isNaN)) throw new Error(`Can't read: ${line}`);
    return state;
  });
}
