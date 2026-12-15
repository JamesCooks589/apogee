import { strFromU8, unzipSync } from "fflate";
import type { Source } from "./celestrak.js";
import { constellationAt } from "./constellations.js";

/**
 * What Webb is scheduled to look at, and where that is in the sky. The Space Telescope Science
 * Institute publishes a schedule each week without positions. Those come from each programme's
 * proposal, or from Horizons for planets, moons, asteroids and comets.
 */

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const SITE = "https://www.stsci.edu";
/** The clock goes 30 days back, and each schedule covers about a week. */
const SCHEDULES = 6;
const KEEP = 35 * DAY;
/** Leaves time to finish what's started. Anything missed is found the next day. */
const TIME_FOR_PROPOSALS = 80_000;
/** A few proposals are huge. The largest seen was 15 MB. */
const LARGEST = 40_000_000;

/** One thing on the schedule. */
export interface Visit {
  /** Programme, observation and visit number, such as 10674:2:1. */
  id: string;
  start: string;
  minutes: number;
  /** Such as "NIRCam Imaging". */
  mode: string;
  /** What the astronomers call it. Missing when Webb isn't looking at anything in particular. */
  target?: string;
  /** Such as "Galaxy". */
  category?: string;
  keywords?: string;
  /** Moves against the stars, like a planet. */
  moving?: boolean;
  /** Where it is, in degrees. Missing when that isn't known. */
  ra?: number;
  dec?: number;
  /** Such as "Cetus, the Whale". */
  constellation?: string;
}

export interface WebbFile {
  fetchedAt: string;
  /** What each programme is called, by number. */
  programmes: Record<string, string>;
  /** In order. */
  visits: Visit[];
}

/** A target in a proposal: a fixed position, or something Horizons can find. */
export type Place = { ra: number; dec: number } | { command: string };
export interface Proposal {
  title: string;
  places: Map<string, Place>;
}

export const webb: Source = {
  minAge: 20 * HOUR,
  build: async (previous) => {
    const began = Date.now();
    const known = previous ? (JSON.parse(previous) as WebbFile) : undefined;
    const page = await download(`${SITE}/jwst/science-execution/observing-schedules`);
    const links = readLinks(await page.text()).slice(0, SCHEDULES);
    const weeks: Visit[][] = [];
    for (const link of links) weeks.push(readSchedule(await (await download(SITE + link)).text()));
    const visits = combine(weeks).filter(({ start }) => Date.parse(start) > began - KEEP);
    if (visits.length === 0) throw new Error("The schedules have no visits in them");

    const programmes: WebbFile["programmes"] = {};
    const before = new Map(known?.visits.map((visit) => [`${visit.id} ${visit.target}`, visit]));
    const wanted = new Map<string, Visit[]>();
    for (const visit of visits) {
      const programme = programmeOf(visit);
      const title = known?.programmes[programme];
      const old = before.get(`${visit.id} ${visit.target}`);
      if (old && (!visit.moving || old.start === visit.start)) {
        visit.ra = old.ra;
        visit.dec = old.dec;
      }
      if (title) programmes[programme] = title;
      if (visit.target && (visit.ra === undefined || !title)) {
        wanted.set(programme, [...(wanted.get(programme) ?? []), visit]);
      }
    }

    const commands: [Visit, string][] = [];
    // What's coming up matters more than what's done. Two at a time, to go easy on their server.
    const queue = [...wanted].toReversed();
    const work = async () => {
      for (let next = queue.shift(); next; next = queue.shift()) {
        if (Date.now() - began > TIME_FOR_PROPOSALS) return;
        const [programme, missing] = next;
        try {
          const proposal = await readProposal(programme);
          programmes[programme] = proposal.title;
          for (const visit of missing) {
            const place = proposal.places.get(simplify(visit.target!));
            if (place && "ra" in place) Object.assign(visit, place);
            else if (place) commands.push([visit, place.command]);
          }
        } catch (error) {
          console.warn(`No proposal for programme ${programme}.`, error);
        }
      }
    };
    await Promise.all([work(), work()]);

    // Horizons asks for one request at a time.
    for (const [visit, command] of commands) {
      if (Date.now() - began > TIME_FOR_PROPOSALS) break;
      try {
        Object.assign(visit, await findMoving(command, Date.parse(visit.start)));
      } catch (error) {
        console.warn(`No position for ${visit.target}.`, error);
      }
    }
    for (const visit of visits) {
      if (visit.ra === undefined || visit.dec === undefined) continue;
      visit.constellation = constellationAt(visit.ra, visit.dec);
    }
    const lost = visits.filter(({ target, ra }) => target && ra === undefined).length;
    console.log(`${visits.length} visits, ${lost} without a position.`);
    // The last copy is better than that.
    if (lost > visits.length / 2) throw new Error("Most positions are missing");
    const file: WebbFile = { fetchedAt: new Date(began).toISOString(), programmes, visits };
    return `${JSON.stringify(file)}\n`;
  },
};

const programmeOf = ({ id }: Visit) => id.split(":")[0]!;

async function download(url: string): Promise<Response> {
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response;
}

/** The weekly schedules on the page that lists them, newest first. */
export function readLinks(page: string): string[] {
  const links = page.matchAll(/href="(\/files\/[^"]*\/(\d{8})_report_\d+\.txt)"/g);
  const byDate = new Map(Array.from(links, ([, link, date]) => [link!, date!]));
  if (byDate.size === 0) throw new Error("No schedules on the page");
  return [...byDate].toSorted(([, a], [, b]) => b.localeCompare(a)).map(([link]) => link);
}

/** Reads a schedule, a table whose columns line up under rows of dashes. */
export function readSchedule(text: string): Visit[] {
  const lines = text.split(/\r?\n/);
  const rule = lines.findIndex((line) => line.startsWith("-----"));
  if (rule < 1) throw new Error("The schedule isn't a table");
  const columns = Array.from(lines[rule]!.matchAll(/-+/g), ({ index, 0: dashes }) => {
    return [index, index + dashes.length] as const;
  });
  const names = columns.map(([from, to]) => lines[rule - 1]!.slice(from, to).trim());
  const visits: Visit[] = [];
  for (const line of lines.slice(rule + 1)) {
    const cell = (name: string) => {
      const column = names.indexOf(name);
      if (column === -1) throw new Error(`The schedule has no ${name}`);
      const [from, to] = columns[column]!;
      return line.slice(from, column === columns.length - 1 ? undefined : to).trim();
    };
    // Calibration that runs alongside something else has no time of its own.
    const start = Date.parse(cell("SCHEDULED START TIME"));
    const length = /^(\d+)\/(\d+):(\d+):(\d+)$/.exec(cell("DURATION"));
    if (Number.isNaN(start) || !length) continue;
    const [days, hours, minutes, seconds] = length.slice(1).map(Number);
    visits.push({
      id: cell("VISIT ID"),
      start: new Date(start).toISOString(),
      minutes: Math.round(days! * 1440 + hours! * 60 + minutes! + seconds! / 60),
      mode: cell("SCIENCE INSTRUMENT AND MODE"),
      target: cell("TARGET NAME") || undefined,
      category: cell("CATEGORY") || undefined,
      keywords: cell("KEYWORDS") || undefined,
      moving: cell("VISIT TYPE").includes("MOVING") || undefined,
    });
  }
  return visits;
}

/** Joins schedules given newest first. Each one replaces anything the older ones had planned by then. */
export function combine(weeks: Visit[][]): Visit[] {
  let until = Infinity;
  const kept: Visit[] = [];
  for (const week of weeks) {
    const visits = week.filter(({ start }) => Date.parse(start) < until);
    kept.push(...visits);
    for (const { start } of week) until = Math.min(until, Date.parse(start));
  }
  return kept.toSorted((a, b) => a.start.localeCompare(b.start));
}

const simplify = (name: string) => name.toLowerCase().replaceAll(/[^a-z0-9]/g, "");

async function readProposal(programme: string): Promise<Proposal> {
  const response = await download(`${SITE}/jwst/phase2-public/${programme}.aptx`);
  const zip = new Uint8Array(await response.arrayBuffer());
  if (zip.length > LARGEST) throw new Error("Too big to read");
  const files = unzipSync(zip, { filter: ({ name }) => name.endsWith(".xml") });
  const xml = Object.values(files)[0];
  if (!xml) throw new Error("No proposal in the file");
  return parseProposal(strFromU8(xml));
}

const readText = (xml: string) =>
  xml
    .replaceAll(/&#(x?)([0-9a-f]+);/gi, (_, hex: string, code: string) =>
      String.fromCodePoint(Number.parseInt(code, hex ? 16 : 10)),
    )
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'")
    .replaceAll("&amp;", "&")
    .replaceAll(/\s+/g, " ")
    .trim();

/** The title and targets. These files can be 60 MB, so it only looks for what it needs. */
export function parseProposal(xml: string): Proposal {
  const title = /<Title>([\s\S]*?)<\/Title>/.exec(xml)?.[1];
  if (!title) throw new Error("The proposal has no title");
  const places = new Map<string, Place>();
  // Observations mention targets too, but only a target itself has a type.
  for (const [, target] of xml.matchAll(/<Target [^>]*type="[^>]*>([\s\S]*?)<\/Target>/g)) {
    const name = /<TargetName>([\s\S]*?)<\/TargetName>/.exec(target!)?.[1];
    const place = readPlace(target!);
    if (name && place && !places.has(simplify(readText(name)))) {
      places.set(simplify(readText(name)), place);
    }
  }
  return { title: readText(title), places };
}

function readPlace(target: string): Place | undefined {
  const position = /<EquatorialCoordinates Value="([^"]+)"/.exec(target)?.[1];
  if (position) return readPosition(position);
  const id = /HorizonsId="([^"]+)"/.exec(target)?.[1];
  // Comets have an entry for every time round the Sun, and CAP picks the latest.
  if (id) return { command: `DES=${id};${/HorizonsId="1\d{6}"/.test(target) ? "CAP" : ""}` };
  // The last is the most exact, as in Jupiter, then Europa. Some are a spot on Jupiter instead.
  const names = Array.from(target.matchAll(/<Level\d [^>]*\bName="([^"]+)"/g), ([, name]) => name!);
  const body = names.map((name) => BODIES[name.toLowerCase()]).findLast(Boolean);
  return body ? { command: String(body) } : undefined;
}

/** Reads hours, minutes and seconds, then degrees, minutes and seconds: 22 11 45.9208 -03 49 44.54 */
export function readPosition(text: string): { ra: number; dec: number } | undefined {
  const parts = text.trim().split(/[\s:]+/);
  const [h, m, s, d, dm, ds] = parts.map((part) => Math.abs(Number(part)));
  if (parts.length !== 6 || parts.some((part) => Number.isNaN(Number(part)))) return undefined;
  // Checked as text, because -00 is south too.
  const sign = parts[3]!.startsWith("-") ? -1 : 1;
  const round = (degrees: number) => Math.round(degrees * 1e4) / 1e4;
  return {
    ra: round(15 * (h! + m! / 60 + s! / 3600)),
    dec: round(sign * (d! + dm! / 60 + ds! / 3600)),
  };
}

/** Horizons' numbers for what proposals only name. */
const BODIES: Record<string, number> = {
  ...{ mars: 499, jupiter: 599, saturn: 699, uranus: 799, neptune: 899, pluto: 999 },
  ...{ phobos: 401, deimos: 402, io: 501, europa: 502, ganymede: 503, callisto: 504 },
  ...{ amalthea: 505, himalia: 506, thebe: 514, adrastea: 515, metis: 516 },
  ...{ mimas: 601, enceladus: 602, tethys: 603, dione: 604, rhea: 605, titan: 606 },
  ...{ hyperion: 607, iapetus: 608, phoebe: 609, ariel: 701, umbriel: 702, titania: 703 },
  ...{ oberon: 704, miranda: 705, triton: 801, nereid: 802, proteus: 808, charon: 901 },
};

/** Where something that moves is at this time, as Webb sees it. */
async function findMoving(command: string, time: number): Promise<{ ra: number; dec: number }> {
  const url = new URL("https://ssd.jpl.nasa.gov/api/horizons.api");
  const options = {
    COMMAND: command,
    OBJ_DATA: "NO",
    EPHEM_TYPE: "OBSERVER",
    CENTER: "500@-170",
    TLIST: new Date(time).toISOString().slice(0, 16).replace("T", " "),
    QUANTITIES: "1",
    ANG_FORMAT: "DEG",
    CSV_FORMAT: "YES",
  };
  url.searchParams.set("format", "text");
  for (const [name, value] of Object.entries(options)) url.searchParams.set(name, `'${value}'`);
  return readMoving(await (await download(url.href)).text());
}

export function readMoving(answer: string): { ra: number; dec: number } {
  const row = /\$\$SOE\s+([^\n]*)/.exec(answer)?.[1]?.split(",");
  const [ra, dec] = (row ?? []).slice(3, 5).map((cell) => (cell.trim() ? Number(cell) : NaN));
  if (ra === undefined || dec === undefined || Number.isNaN(ra + dec)) {
    throw new Error(`No position in: ${answer.slice(-300)}`);
  }
  return { ra, dec };
}
