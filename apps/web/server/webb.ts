import { strFromU8, unzipSync } from "fflate";
import type { Source } from "./celestrak.js";
import {
  combine,
  DAY,
  download,
  HOUR,
  locate,
  readPosition,
  simplify,
  SITE,
  toBody,
  type Place,
  type Proposal,
  type Schedule,
  type Visit,
} from "./telescope.js";

/**
 * What Webb is scheduled to look at, and where that is in the sky. The Space Telescope Science
 * Institute publishes a schedule each week without positions. Those come from each programme's
 * proposal, or from Horizons for planets, moons, asteroids and comets.
 */

/** The clock goes 30 days back, and each schedule covers about a week. */
const SCHEDULES = 6;
const KEEP = 35 * DAY;
/** A few proposals are huge. The largest seen was 15 MB. */
const LARGEST = 40_000_000;

export const webb: Source = {
  minAge: 20 * HOUR,
  build: async (previous) => {
    const began = Date.now();
    const known = previous ? (JSON.parse(previous) as Schedule) : undefined;
    const page = await download(`${SITE}/jwst/science-execution/observing-schedules`);
    const links = readLinks(await page.text()).slice(0, SCHEDULES);
    const weeks: Visit[][] = [];
    for (const link of links) weeks.push(readSchedule(await (await download(SITE + link)).text()));
    const visits = combine(weeks).filter(({ start }) => Date.parse(start) > began - KEEP);
    if (visits.length === 0) throw new Error("The schedules have no visits in them");

    const programmes = await locate({ visits, known, began, readProposal, observer: "500@-170" });
    const lost = visits.filter(({ target, ra }) => target && ra === undefined).length;
    console.log(`${visits.length} visits, ${lost} without a position.`);
    // The last copy is better than that.
    if (lost > visits.length / 2) throw new Error("Most positions are missing");
    const file: Schedule = { fetchedAt: new Date(began).toISOString(), programmes, visits };
    return `${JSON.stringify(file)}\n`;
  },
};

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
  const command = toBody(names);
  return command ? { command } : undefined;
}
