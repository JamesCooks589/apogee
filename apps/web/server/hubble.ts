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
 * What Hubble is scheduled to look at, and where that is in the sky. Its weekly timelines list
 * every exposure, so this joins them into visits.
 */

const TIMELINES = `${SITE}/ftp/observing/weekly_timeline/`;
/** The clock goes 30 days back, and each timeline covers about a week. */
const WEEKS = 7;
const KEEP = 35 * DAY;
const MINUTE = 60 * 1000;
/** Checks closer together than this count as one. */
const GAP = 12 * MINUTE;
/** Timelines cut longer names short. */
const LONGEST_NAME = 29;

export const hubble: Source = {
  minAge: 20 * HOUR,
  build: async (previous) => {
    const began = Date.now();
    const known = previous ? (JSON.parse(previous) as Schedule) : undefined;
    const names = readNames(await (await download(TIMELINES)).text()).slice(0, WEEKS);
    const weeks: Visit[][] = [];
    const titles: Schedule["programmes"] = {};
    for (const name of names) {
      const timeline = await (await download(TIMELINES + name)).text();
      weeks.push(readTimeline(timeline));
      Object.assign(titles, readTitles(timeline));
    }
    const visits = combine(weeks).filter(({ start }) => Date.parse(start) > began - KEEP);
    if (visits.length === 0) throw new Error("The timelines have no visits in them");

    // Planets look the same from anywhere near the Earth, so it's seen from the Earth's centre.
    const programmes = await locate({
      ...{ visits, known, began, titles, readProposal },
      observer: "500@399",
    });
    const aimed = visits.filter(({ target }) => target);
    const lost = aimed.filter(({ ra }) => ra === undefined).length;
    console.log(`${aimed.length} visits to a target, ${lost} without a position.`);
    // The last copy is better than that.
    if (lost > aimed.length / 2) throw new Error("Most positions are missing");
    const file: Schedule = { fetchedAt: new Date(began).toISOString(), programmes, visits };
    return `${JSON.stringify(file)}\n`;
  },
};

/** The weekly timelines in the folder, newest first. Their names end in the month, day and year. */
export function readNames(page: string): string[] {
  const links = page.matchAll(/href="(timeline_(\d\d)_(\d\d)_(\d\d))"/g);
  const dates = new Map(Array.from(links, ([, name, m, d, y]) => [name!, `${y}${m}${d}`]));
  if (dates.size === 0) throw new Error("No timelines in the folder");
  return [...dates].toSorted(([, a], [, b]) => b.localeCompare(a)).map(([name]) => name);
}

interface Exposure {
  /** Proposal number and visit, such as 18359:2D. */
  id: string;
  from: number;
  to: number;
  target: string;
  instrument: string;
  mode: string;
  aperture: string;
  filter: string;
}

/** Lamps, shutters and the Earth, which instruments use to check themselves. */
const INTERNAL =
  /^(DARK|BIAS|WAVE|WAVEHITM|WAVELINE|TUNGSTEN|DEUTERIUM|KRYPTON|INTFLAT|CCDFLAT|NONE|DARK-.*|EARTH-CALIB.*)$/;

/** Reads a timeline into visits to a target, and the checks in between. */
export function readTimeline(text: string): Visit[] {
  const visits = new Map<string, Exposure[]>();
  const checks: Exposure[] = [];
  for (const exposure of readExposures(text)) {
    const { id, target } = exposure;
    if (INTERNAL.test(target)) checks.push(exposure);
    // ANY is whatever another instrument happens to be pointing at.
    else if (/^\d/.test(id) && target !== "ANY") {
      visits.set(id, [...(visits.get(id) ?? []), exposure]);
    }
  }
  const looking = [...visits.values()].flatMap(toVisits);
  const busy = looking.map(({ start, minutes }) => {
    return [Date.parse(start), Date.parse(start) + minutes * MINUTE] as const;
  });
  const checking = join(checks)
    .flatMap((check) => subtract(check, busy))
    .map(([from, to]) => ({
      id: "",
      start: new Date(from).toISOString(),
      minutes: Math.round((to - from) / MINUTE),
      mode: "Calibration",
    }))
    .filter(({ minutes }) => minutes >= 5);
  return [...looking, ...checking].toSorted((a, b) => a.start.localeCompare(b.start));
}

/** The exposures, in a table whose columns start under rows of dashes. */
function readExposures(text: string): Exposure[] {
  const lines = text.split(/\r?\n/);
  const rule = lines.find((line) => /^-{8} -{8} /.test(line));
  if (!rule) throw new Error("The timeline isn't a table");
  // Some cells are wider than their dashes, so they run up to the next column.
  const starts = Array.from(rule.matchAll(/-+/g), ({ index }) => index);
  const exposures: Exposure[] = [];
  for (const line of lines) {
    if (!/^\d{4}\.\d{3} \d\d:/.test(line)) continue;
    const cells = starts.map((start, column) => line.slice(start, starts[column + 1]).trim());
    const [day, begin, end, visit, , , target, instrument, mode, aperture, filter] = cells;
    const from = readTime(day!, begin!);
    let to = readTime(day!, end!);
    if (to < from) to += DAY;
    if (Number.isNaN(from + to)) throw new Error(`No time in: ${line}`);
    exposures.push({
      ...{ id: `${visit!.slice(0, 5)}:${visit!.slice(5)}`, from, to },
      ...{ target: target!, instrument: instrument!, mode: mode! },
      ...{ aperture: aperture!, filter: filter! },
    });
  }
  return exposures;
}

/** Reads a year and day of the year, such as 2026.350, and a time. */
function readTime(day: string, time: string): number {
  const [year, number] = day.split(".").map(Number);
  return Date.parse(`${year}-01-01T${time}Z`) + (number! - 1) * DAY;
}

const isLiningUp = ({ mode }: Exposure) => mode.startsWith("ACQ");

/** One visit can have a few targets, one after the other. */
function toVisits(exposures: Exposure[]): Visit[] {
  // Finding a nearby star first is part of looking at the target.
  const real = new Set(exposures.filter((one) => !isLiningUp(one)).map(({ target }) => target));
  const runs: Exposure[][] = [];
  for (const exposure of exposures.toSorted((a, b) => a.from - b.from)) {
    const run = runs.at(-1);
    const same = run?.some(({ target }) => target === exposure.target || !real.has(target));
    if (run && (same || (real.size > 0 && !real.has(exposure.target)))) run.push(exposure);
    else runs.push([exposure]);
  }
  return runs.map((run) => {
    const start = run[0]!.from;
    const end = Math.max(...run.map(({ to }) => to));
    return {
      id: run[0]!.id,
      start: new Date(start).toISOString(),
      minutes: Math.max(1, Math.round((end - start) / MINUTE)),
      mode: modeOf(run),
      target: run.find(({ target }) => real.has(target))?.target ?? run[0]!.target,
    };
  });
}

type Span = [from: number, to: number];

/** Joins spans of time that overlap or nearly touch. */
function join(spans: { from: number; to: number }[]): Span[] {
  const joined: Span[] = [];
  for (const { from, to } of spans.toSorted((a, b) => a.from - b.from)) {
    const last = joined.at(-1);
    if (last && from - last[1] < GAP) last[1] = Math.max(last[1], to);
    else joined.push([from, to]);
  }
  return joined;
}

/** What's left of a span once others are taken out. */
function subtract(span: Span, others: (readonly [number, number])[]): Span[] {
  let left = [span];
  for (const [from, to] of others) {
    left = left.flatMap(([a, b]): Span[] => {
      const parts: Span[] = [
        [a, Math.min(b, from)],
        [Math.max(a, to), b],
      ];
      return to <= a || from >= b ? [[a, b]] : parts.filter(([start, end]) => end > start);
    });
  }
  return left;
}

/** What it spends most of a visit doing, worded like Webb's schedule. */
function modeOf(run: Exposure[]): string {
  const work = run.filter((exposure) => !isLiningUp(exposure));
  const times = new Map<string, number>();
  for (const exposure of work.length > 0 ? work : run) {
    const mode = readMode(exposure);
    times.set(mode, (times.get(mode) ?? 0) + exposure.to - exposure.from);
  }
  return [...times].toSorted(([, a], [, b]) => b - a)[0]![0];
}

function readMode({ instrument, aperture, filter }: Exposure): string {
  const name = instrument.split("/")[0]!;
  // Its blocking bars and wedges.
  if (name === "STIS" && /WEDGE|BAR/.test(aperture)) return "STIS Coronagraphy";
  if (name === "COS") return filter.startsWith("MIRROR") ? "COS Imaging" : "COS Spectroscopy";
  const splits = /^(G|E|PR)\d{3}/.test(filter);
  if (name === "STIS") return splits ? "STIS Spectroscopy" : "STIS Imaging";
  return splits ? `${name} Wide Field Slitless Spectroscopy` : `${name} Imaging`;
}

/** The list at the end of a timeline, of what each programme is called. */
export function readTitles(timeline: string): Schedule["programmes"] {
  const list = timeline.slice(timeline.indexOf("Proposal Title"));
  const rows = list.matchAll(/^ *(\d{5}) +\S+ +\S.*? {2,}(.*\S)/gm);
  return Object.fromEntries(Array.from(rows, ([, programme, rest]) => [programme!, rest!]));
}

async function readProposal(programme: string): Promise<Proposal> {
  return parseProposal(await (await download(`${SITE}/hst/phase2-public/${programme}.pro`)).text());
}

/** The title and targets of a proposal, laid out to be printed. */
export function parseProposal(text: string): Proposal {
  const title = /^Title\s*\n([\s\S]*?)\n-{20}/m.exec(text.replaceAll("\r", ""))?.[1];
  if (!title) throw new Error("The proposal has no title");
  const places = new Map<string, Place>();
  const add = (name: string, place: Place) => {
    for (const key of [simplify(name), simplify(name.slice(0, LONGEST_NAME))]) {
      if (!places.has(key)) places.set(key, place);
    }
  };
  for (const block of text.replaceAll("\r", "").split(/^-{20,}\n/m)) addFixed(block, add);
  for (const target of text.split(/^TARGET NUMBER:/m).slice(1)) addMoving(target, add);
  return { title: title.replaceAll(/\s+/g, " ").trim(), places };
}

type Add = (name: string, place: Place) => void;

/** Reads a target with a fixed position, from columns that wrap onto the next lines. */
function addFixed(block: string, add: Add) {
  const lines = block.split("\n");
  const ra = /^.{35,45}RA=(\d+)H(\d+)M([\d.]+)S/m.exec(block);
  const dec = /DEC=([+-]?\d+)D(\d+)'([\d.]+)"/.exec(block);
  if (!/^\d+ /.test(block) || !ra || !dec) return;
  // Then come the notes, which run right across.
  const notes = lines.findIndex((line) => /^ {4}(Reference Frame|Epoch|Comments)/.test(line));
  const rows = lines.slice(0, notes === -1 ? undefined : notes);
  const column = (from: number, to: number) => rows.map((row) => row.slice(from, to).trim());
  const position = [...ra.slice(1), ...dec.slice(1)].join(" ");
  add(column(4, 17).join(""), {
    ...readPosition(position),
    keywords: column(17, 41).join(" ").trim() || undefined,
  });
}

/** Reads a target that moves. What it's near is on the left, then on the right. */
function addMoving(target: string, add: Add) {
  const name = /TARGET NAME: (.*)/.exec(target)?.[1];
  const keywords = /TARGET DESCRIPTION: ([\s\S]*?)\n-{20}/.exec(target)?.[1];
  if (!name) return;
  const place = { keywords: keywords?.replaceAll(/\s+/g, " ").trim() };
  const [first, second] = target.split("TARGET POSITION LEVEL 3");
  const half = (text: string | undefined, from: number, to?: number) =>
    (text ?? "").split("\n").map((line) => line.slice(from, to));
  const levels = [...half(first, 0, 68), ...half(first, 68), ...half(second, 0, 68)].join("\n");
  const body = toBody(Array.from(levels.matchAll(/STD ?= ?(\w+)/g), ([, body]) => body!));
  // Such as C/2025 N1 or 67P. CAP picks the latest of its trips round the Sun.
  const comet = /\b([CP]\/\d{4} [A-Z]+\d+|\d+P)\b/.exec(`${keywords} ${name}`)?.[1];
  // Asteroids go by their number, as in (4709) Ennomos.
  const isAsteroid = keywords?.startsWith("ASTEROID");
  const number = isAsteroid ? /\((\d+)\)|^(\d+)\b/m.exec(`${keywords}\n${name}`) : null;
  const command = comet ? `DES=${comet};CAP` : number ? `${number[1] ?? number[2]};` : body;
  add(name.trim(), command ? { ...place, command } : place);
}
