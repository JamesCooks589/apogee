/**
 * How far along a timeline a scrolled page is: 2 at its third stop, 2.5 halfway from there to the
 * fourth, and -1 before the first. Stops are scroll positions, and end is as far as it scrolls.
 */
export function placeAt(scroll: number, stops: number[], end: number): number {
  const last = stops.length - 1;
  // The last part may be too short to ever reach the top.
  if (scroll >= Math.min(stops[last]!, end - 1)) return last;
  const next = stops.findIndex((stop) => stop > scroll);
  if (next === 0) return -1;
  const from = stops[next - 1]!;
  const to = Math.min(stops[next]!, end);
  return next - 1 + (scroll - from) / (to - from);
}

/** The opposite: where to scroll to for a place on the timeline, however far past its ends. */
export function scrollFor(place: number, stops: number[], end: number): number {
  const last = stops.length - 1;
  const held = Math.min(last, Math.max(0, place));
  const before = Math.min(last - 1, Math.floor(held));
  const from = stops[before]!;
  return Math.min(end, from + (held - before) * (stops[before + 1]! - from));
}
