import { Vector3 } from "three";

/** One thing on Webb's schedule, from server/webb.ts. */
export interface Visit {
  id: string;
  start: string;
  minutes: number;
  mode: string;
  target?: string;
  category?: string;
  keywords?: string;
  moving?: boolean;
  /** In degrees. Missing when it isn't known. */
  ra?: number;
  dec?: number;
  constellation?: string;
}

export interface WebbSchedule {
  fetchedAt: string;
  /** What each programme is called, by number. */
  programmes: Record<string, string>;
  visits: Visit[];
}

export interface Moment {
  /** What's on now. Undefined while Webb turns from one thing to the next. */
  now: Visit | undefined;
  next: Visit | undefined;
}

const MINUTE = 60_000;
const startOf = (visit: Visit) => Date.parse(visit.start);
const endOf = (visit: Visit) => startOf(visit) + visit.minutes * MINUTE;

/** What's on the schedule at this time, or undefined when it doesn't cover it. */
export function momentAt({ visits }: WebbSchedule, time: number): Moment | undefined {
  const after = visits.findIndex((visit) => startOf(visit) > time);
  const index = (after === -1 ? visits.length : after) - 1;
  const latest = visits[index];
  if (!latest) return undefined;
  const now = time < endOf(latest) ? latest : undefined;
  const next = visits[index + 1];
  return now || next ? { now, next } : undefined;
}

/** A position in the sky as a direction in the scene. */
export function skyDirection(ra: number, dec: number): Vector3 {
  const [a, d] = [(ra * Math.PI) / 180, (dec * Math.PI) / 180];
  return new Vector3(Math.cos(d) * Math.cos(a), Math.sin(d), -Math.cos(d) * Math.sin(a));
}

export interface Aim {
  direction: Vector3;
  /** Whether it's looking at a target now, rather than turning or checking its instruments. */
  steady: boolean;
}

/** How long to take over a turn, at most. Really it depends on how far it is. */
const LONGEST_TURN = 40 * MINUTE;

/** Which way Webb points, turning between targets just before the next one starts. */
export function aimAt(schedule: WebbSchedule, time: number): Aim | undefined {
  if (!momentAt(schedule, time)) return undefined;
  const aimed = schedule.visits.filter(({ ra }) => ra !== undefined);
  const after = aimed.findIndex((visit) => startOf(visit) > time);
  const next = after === -1 ? undefined : aimed[after];
  const last = aimed[(after === -1 ? aimed.length : after) - 1];
  const from = last && skyDirection(last.ra!, last.dec!);
  const to = next && skyDirection(next.ra!, next.dec!);
  if (!from || !to) {
    const direction = from ?? to;
    return direction && { direction, steady: last !== undefined && time < endOf(last) };
  }
  if (time < endOf(last!)) return { direction: from, steady: true };
  const start = startOf(next!);
  const begin = Math.max(endOf(last!), start - LONGEST_TURN);
  const share = Math.min(1, Math.max(0, (time - begin) / Math.max(start - begin, 1)));
  const eased = share * share * (3 - 2 * share);
  const angle = from.angleTo(to);
  if (angle < 1e-6) return { direction: to, steady: false };
  const direction = from
    .multiplyScalar(Math.sin((1 - eased) * angle))
    .addScaledVector(to, Math.sin(eased * angle))
    .normalize();
  return { direction, steady: false };
}

/** The first that fits is used, so the most telling ones come first. */
const KINDS: [RegExp, string][] = [
  [/sky background|_(bkg|background|sky)$|-background/i, "Empty sky, to compare with"],
  [/supernova remnant/i, "What’s left of an exploded star"],
  [/supernova/i, "An exploding star"],
  [/quasar/i, "A galaxy outshone by its black hole"],
  [/high-redshift cluster/i, "A very distant cluster of galaxies"],
  [/high-redshift|lyman-(break|alpha)/i, "A very distant galaxy"],
  [/active gal|seyfert/i, "A galaxy with a busy black hole"],
  [/brown dwarf/i, "A brown dwarf, not quite a star"],
  [/exoplanet/i, "A star with planets"],
  [/circumstellar|protoplanetary|debris dis/i, "A star with dust around it"],
  [/white dwarf/i, "The core of a dead star"],
  [/asteroid/i, "An asteroid"],
  [/comet/i, "A comet"],
  [/satellite/i, "A moon"],
  [/planet\b/i, "A planet"],
  [/merg|interacting gal/i, "Galaxies colliding"],
  [/spiral gal/i, "A spiral galaxy"],
  [/star clusters|stellar cluster/i, "A cluster of stars"],
  [/clusters of galaxies|abell|rich cluster|galaxy group/i, "A cluster of galaxies"],
  [/nebula|\bISM\b/i, "A cloud of gas and dust"],
  [/calibration/i, "A target for checking its instruments"],
  [/galax/i, "A galaxy"],
  [/star/i, "A star"],
];

/** What kind of thing a target is, in a few words. */
export function kindOf({ target, category, keywords, mode }: Visit): string {
  const isList = !category && /multiobject/i.test(mode);
  const text = `${keywords ?? ""} ${category ?? ""} ${target ?? ""}`.trim();
  return (
    KINDS.find(([pattern]) => pattern.test(text))?.[1] ??
    (isList ? "Many faint objects at once" : "A patch of sky")
  );
}

const WORK: [RegExp, string][] = [
  [/station keeping/i, "Firing its thrusters to stay in place"],
  [/commanding/i, "Following commands from Earth"],
  [/WFSC|PIL imaging/i, "Checking its mirrors are lined up"],
  [/dark|flat|lamp|calibration|engineering|wheel|anneal/i, "Checking its instruments"],
  [/coronagraph/i, "Blocking out a bright star to see what’s beside it"],
  [/time series|single-object/i, "Watching its light change"],
  [/multiobject|wide field slitless/i, "Splitting the light of many objects into colours"],
  [/spectroscopy/i, "Splitting its light into colours, to see what it’s made of"],
  [/imaging|interferometry/i, "Taking pictures"],
];

/** What Webb is doing in a visit, in a few words. */
export function workOf({ mode }: Visit): string {
  return WORK.find(([pattern]) => pattern.test(mode))?.[1] ?? "Working";
}

/** The name astronomers gave a target, made easier to read. */
export const nameOf = (target: string) =>
  target.replaceAll("_", " ").replaceAll(/\s+/g, " ").trim();

export const programmeOf = ({ id }: Visit) => id.split(":")[0]!;
