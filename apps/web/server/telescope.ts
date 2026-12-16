import { constellationAt } from "./constellations.js";

/**
 * What the Webb and Hubble schedules share. The Space Telescope Science Institute runs both, and
 * publishes a schedule each week without positions. Those come from each programme's proposal, or
 * from Horizons for planets, moons, asteroids and comets.
 */

const MINUTE = 60 * 1000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;
export const SITE = "https://www.stsci.edu";
/** Leaves time to finish what's started. Anything missed is found the next day. */
const TIME_FOR_PROPOSALS = 80_000;

/** One thing on the schedule. */
export interface Visit {
  /** The programme, then its observation or visit, such as 10674:2:1. */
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

export interface Schedule {
  fetchedAt: string;
  /** What each programme is called, by number. */
  programmes: Record<string, string>;
  /** In order. */
  visits: Visit[];
}

/** A target in a proposal. */
export interface Place {
  /** A fixed position, or how Horizons can find it. */
  ra?: number;
  dec?: number;
  command?: string;
  keywords?: string;
}
export interface Proposal {
  title: string;
  places: Map<string, Place>;
}

interface Search {
  visits: Visit[];
  known: Schedule | undefined;
  began: number;
  /** Titles to use until the proposal is read. */
  titles?: Schedule["programmes"];
  readProposal: (programme: string) => Promise<Proposal>;
  /** What Horizons calls the place it's seen from. */
  observer: string;
}

/** Adds where each target is, and returns what each programme is called. */
export async function locate(search: Search): Promise<Schedule["programmes"]> {
  const { visits, known, began, readProposal, observer } = search;
  const programmes: Schedule["programmes"] = {};
  const before = new Map(known?.visits.map((visit) => [`${visit.id} ${visit.target}`, visit]));
  const wanted = new Map<string, Visit[]>();
  for (const visit of visits) {
    const programme = programmeOf(visit);
    const title = known?.programmes[programme] ?? search.titles?.[programme];
    const old = before.get(`${visit.id} ${visit.target}`);
    if (old && (!(visit.moving ?? old.moving) || old.start === visit.start)) {
      visit.ra = old.ra;
      visit.dec = old.dec;
      visit.keywords ??= old.keywords;
      visit.moving ??= old.moving;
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
          if (!place) continue;
          const { command, ...rest } = place;
          Object.assign(visit, rest);
          if (command) {
            visit.moving = true;
            commands.push([visit, command]);
          }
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
      Object.assign(visit, await findMoving(command, Date.parse(visit.start), observer));
    } catch (error) {
      console.warn(`No position for ${visit.target}.`, error);
    }
  }
  for (const visit of visits) {
    if (visit.ra === undefined || visit.dec === undefined) continue;
    visit.constellation = constellationAt(visit.ra, visit.dec);
  }
  return programmes;
}

const programmeOf = ({ id }: Visit) => id.split(":")[0]!;

export async function download(url: string): Promise<Response> {
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response;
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

export const simplify = (name: string) => name.toLowerCase().replaceAll(/[^a-z0-9]/g, "");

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

/** The most exact of these that Horizons knows, as in Jupiter, then Europa. */
export function toBody(names: string[]): string | undefined {
  return names
    .map((name) => BODIES[name.toLowerCase()])
    .findLast(Boolean)
    ?.toString();
}

/** Where something that moves is at this time, as the telescope sees it. */
async function findMoving(
  command: string,
  time: number,
  observer: string,
): Promise<{ ra: number; dec: number }> {
  const url = new URL("https://ssd.jpl.nasa.gov/api/horizons.api");
  const options = {
    COMMAND: command,
    OBJ_DATA: "NO",
    EPHEM_TYPE: "OBSERVER",
    CENTER: observer,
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
