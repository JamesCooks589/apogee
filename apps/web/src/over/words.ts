import type { Pass } from "./passes";
import { compass } from "./sky";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

const timeFormat = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });
const dayFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
});

export const timeOf = (time: number) => timeFormat.format(time);

/** The day, by the visitor's own calendar. */
export function dayOf(time: number, now: number): string {
  const midnight = (at: number) => new Date(at).setHours(0, 0, 0, 0);
  // Rounded, because the day the clocks change is an hour longer or shorter.
  const days = Math.round((midnight(time) - midnight(now)) / (24 * HOUR));
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return dayFormat.format(time).replace(",", "");
}

/** How long until then, roughly. */
export function waitFor(time: number, now: number): string {
  const wait = time - now;
  if (wait <= 0) return "now";
  if (wait < 59.5 * MINUTE) return `in ${Math.max(1, Math.round(wait / MINUTE))} min`;
  if (wait < 23.5 * HOUR) return `in ${Math.round(wait / HOUR)} h`;
  const days = Math.round(wait / (24 * HOUR));
  return `in ${days} ${days === 1 ? "day" : "days"}`;
}

/** How high that is, for people who don't think in degrees. */
export function heightOf(elevation: number): string {
  if (elevation < 22) return "low";
  if (elevation < 38) return "a third of the way up";
  if (elevation < 55) return "about halfway up";
  if (elevation < 75) return "high up";
  return "almost overhead";
}

/** Where to look, and what it will do. */
export function describePass({ start, highest, end, fades }: Pass): string {
  const minutes = Math.max(1, Math.round((end.time - start.time) / MINUTE));
  const last = fades ? "fades into Earth’s shadow" : "sinks out of sight";
  const ending = `${last} in the ${compass(end.azimuth)} after ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`;
  const opening = `Look ${compass(start.azimuth)}, ${heightOf(start.elevation)}.`;
  if (highest.elevation - start.elevation < 5) return `${opening} It ${ending}`;
  const peak = Math.round(highest.elevation);
  return `${opening} It climbs to ${peak}°, ${heightOf(peak)}, and ${ending}`;
}
