import type { Source } from "./celestrak.js";
import { constellationAt } from "./constellations.js";
import { combine, DAY, download, HOUR, type Schedule, type Visit } from "./telescope.js";

/**
 * What Chandra is scheduled to look at. The Chandra X-ray Center puts out a schedule for each
 * week, and its catalogue of observations has the full names and what they're for.
 */

const SCHEDULES = "https://cxc.harvard.edu/target_lists/stscheds/";
const CATALOGUE = "https://cda.harvard.edu/srservices/ocatDetails.do?format=text&obsid=";
/** The clock goes 30 days back, and each schedule covers a week. */
const WEEKS = 6;
const KEEP = 35 * DAY;
/** Observations to ask the catalogue about at once. */
const BATCH = 60;

export const chandra: Source = {
  minAge: 20 * HOUR,
  build: async (previous) => {
    const began = Date.now();
    const known = previous ? (JSON.parse(previous) as Schedule) : undefined;
    // The front page has this week and last week, and the older ones are on a page of their own.
    const front = readWeeks(await read(SCHEDULES));
    const older = readNames(await read(`${SCHEDULES}oldscheds.html`));
    const weeks = new Map(front);
    for (const name of older) {
      if (weeks.size >= WEEKS) break;
      const week = weekOf(name);
      if ([...weeks.keys()].some((seen) => weekOf(seen) === week)) continue;
      const page = await read(SCHEDULES + name);
      weeks.set(name.replace(/^stsched|\.html$/g, ""), readTable(page));
    }
    const newestFirst = [...weeks].toSorted(([a], [b]) => dateOf(b) - dateOf(a));
    const visits = combine(newestFirst.map(([, week]) => week)).filter(
      ({ start }) => Date.parse(start) > began - KEEP,
    );
    if (visits.length === 0) throw new Error("The schedules have no visits in them");
    const programmes = await describe(visits, known);
    for (const visit of visits) {
      if (visit.ra === undefined || visit.dec === undefined) continue;
      visit.constellation = constellationAt(visit.ra, visit.dec);
    }
    const file: Schedule = { fetchedAt: new Date(began).toISOString(), programmes, visits };
    return `${JSON.stringify(file)}\n`;
  },
};

/** Their server sometimes hangs up halfway, so it gets three tries. */
async function read(url: string): Promise<string> {
  for (let tries = 1; ; tries++) {
    try {
      return await (await download(url)).text();
    } catch (error) {
      if (tries === 3) throw error;
      await new Promise((resolve) => setTimeout(resolve, 2000 * tries));
    }
  }
}

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

/** When a week starts, from its name, such as DEC2126A for 21 December 2026. */
function dateOf(name: string): number {
  const [, month, day, year] = /([A-Z]{3})(\d\d)(\d\d)[A-Z]$/.exec(name) ?? [];
  return Date.UTC(2000 + Number(year), MONTHS.indexOf(month!), Number(day));
}

/** A week can be planned again, and then the name ends in B instead of A. */
const weekOf = (name: string) => /[A-Z]{3}\d{4}/.exec(name)?.[0];

/** The weekly schedules on the page of older ones, newest first. */
export function readNames(page: string): string[] {
  const names = Array.from(
    page.matchAll(/href="(stsched[A-Z]{3}\d{4}[A-Z]\.html)"/gi),
    (m) => m[1]!,
  );
  if (names.length === 0) throw new Error("No schedules on the page");
  return [...new Set(names)].toSorted((a, b) => dateOf(b.slice(0, -5)) - dateOf(a.slice(0, -5)));
}

/** The weeks on the front page, by name. */
export function readWeeks(page: string): [string, Visit[]][] {
  const weeks = page.split(/<H4[^>]*>/i).slice(1);
  return weeks.flatMap((week) => {
    const name = /^\s*([A-Z]{3}\d{4}[A-Z])\s*</.exec(week)?.[1];
    return name && week.includes("<pre") ? [[name, readTable(week)]] : [];
  });
}

/** A schedule's table, whose columns start under rows of dashes. */
export function readTable(html: string): Visit[] {
  const text = html
    .replaceAll(/<[^>]*>/g, "")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&");
  const lines = text.split(/\r?\n/);
  const rule = lines.find((line) => /^-{6} -{3} -{5} /.test(line));
  if (!rule) throw new Error("The schedule isn't a table");
  const starts = Array.from(rule.matchAll(/-+/g), ({ index }) => index);
  const visits: Visit[] = [];
  for (const line of lines) {
    const cells = starts.map((start, column) => line.slice(start, starts[column + 1]).trim());
    const [, , obsid, , target, start, time, instrument, grating, , ra, dec] = cells;
    const from = readTime(start ?? "");
    if (!/^\d+$/.test(obsid ?? "") || Number.isNaN(from)) continue;
    const minutes = Math.round((Number(time) * 1000) / 60);
    // Engineering time, between observations, has no sequence number.
    if (/^-+$/.test(cells[0]!) || target!.startsWith("CAL-ER")) {
      if (minutes >= 5) {
        visits.push({ id: "", start: new Date(from).toISOString(), minutes, mode: "Calibration" });
      }
      continue;
    }
    const position = { ra: Number(ra), dec: Number(dec) };
    const located = Number.isFinite(position.ra) && Number.isFinite(position.dec) && ra && dec;
    visits.push({
      id: obsid!,
      start: new Date(from).toISOString(),
      minutes: Math.max(1, minutes),
      mode: grating === "NONE" ? `${instrument} Imaging` : `${instrument} ${grating} Spectroscopy`,
      target: target!,
      ...(located ? position : {}),
    });
  }
  return visits;
}

/** Reads a year, day of the year and time, such as 2026:355:05:11:26.817. */
function readTime(text: string): number {
  const [, year, day, time] = /^(\d{4}):(\d{3}):(\d\d:\d\d:\d\d(?:\.\d+)?)$/.exec(text) ?? [];
  if (!year) return NaN;
  return Date.parse(`${year}-01-01T${time}Z`) + (Number(day) - 1) * DAY;
}

/** What the catalogue says about an observation. */
export interface Observation {
  target: string;
  category: string;
  title: string;
  /** Whether it moves across the sky, as planets and comets do. */
  moving: boolean;
}

/** Adds the full names, and returns what each observation is for. */
async function describe(visits: Visit[], known: Schedule | undefined) {
  const programmes: Schedule["programmes"] = {};
  const before = new Map(known?.visits.map((visit) => [visit.id, visit]));
  const wanted: string[] = [];
  for (const visit of visits.filter(({ id }) => id)) {
    const old = before.get(visit.id);
    const title = known?.programmes[visit.id];
    if (old?.category && title) {
      Object.assign(visit, { target: old.target, category: old.category });
      if (old.moving) visit.moving = true;
      programmes[visit.id] = title;
    } else wanted.push(visit.id);
  }
  const found = new Map<string, Observation>();
  const ids = [...new Set(wanted)];
  for (let first = 0; first < ids.length; first += BATCH) {
    const batch = ids.slice(first, first + BATCH);
    try {
      const answer = await read(CATALOGUE + batch.join(","));
      for (const [id, observation] of readCatalogue(answer)) found.set(id, observation);
    } catch (error) {
      // The short names from the schedule will do until the next time.
      console.warn(`The catalogue didn't answer for ${batch.length} observations.`, error);
    }
  }
  for (const visit of visits) {
    const observation = found.get(visit.id);
    if (!observation) continue;
    visit.target = observation.target || visit.target;
    if (observation.category) visit.category = observation.category;
    if (observation.moving) visit.moving = true;
    if (observation.title) programmes[visit.id] = observation.title;
  }
  console.log(`${visits.length} visits, ${found.size} looked up in the catalogue.`);
  return programmes;
}

/** The catalogue's answer: notes starting with #, then a header, a row of widths, and the rows. */
export function readCatalogue(text: string): Map<string, Observation> {
  const lines = text.split(/\r?\n/).filter((line) => line && !line.startsWith("#"));
  const header = lines[0]?.split("\t") ?? [];
  const column = (name: string) => header.indexOf(name);
  const [obsid, target, category, title, object] = [
    ...["OBSID", "TARGET_NAME", "CATEGORY", "PROP_TITLE", "OBJ"].map(column),
  ];
  const observations = new Map<string, Observation>();
  if ([obsid, target, category, title].includes(-1)) return observations;
  for (const line of lines.slice(2)) {
    const cells = line.split("\t").map((cell) => cell.trim());
    const id = cells[obsid!];
    if (!id || !/^\d+$/.test(id)) continue;
    const thing = cells[object!] ?? "";
    observations.set(id, {
      target: cells[target!] ?? "",
      category: cells[category!] ?? "",
      title: (cells[title!] ?? "").replaceAll(/\s+/g, " "),
      moving: thing !== "" && thing !== "NONE",
    });
  }
  return observations;
}
