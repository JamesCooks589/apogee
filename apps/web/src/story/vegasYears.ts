import type { Stage } from "./Player";

/** The years in NASA's pictures of Las Vegas, and which Landsat took each. */
export const years: (Stage & { year: number })[] = [
  {
    year: 1972,
    title: "Landsat 1.",
    text: "Red is plants, seen in infrared: lawns, parks and golf courses. Grey is streets and roofs.",
  },
  { year: 1978, title: "Landsat 2.", text: "A twin of Landsat 1, with the same instruments." },
  {
    year: 1985,
    title: "Landsat 5.",
    text: "Its new instrument, the Thematic Mapper, sees in more colours than the old scanner.",
  },
  {
    year: 1991,
    title: "Landsat 5.",
    text: "Still Landsat 5, already past the three years it was built for.",
  },
  {
    year: 1998,
    title: "Landsat 5.",
    text: "Still Landsat 5. The next one, Landsat 6, never reached orbit.",
  },
  { year: 2004, title: "Landsat 5.", text: "Still Landsat 5, twenty years after its launch." },
  {
    year: 2011,
    title: "Landsat 5.",
    text: "Its Thematic Mapper failed that November, after 27 years.",
  },
  { year: 2017, title: "Landsat 8.", text: "Launched in 2013." },
  { year: 2024, title: "Landsat 9.", text: "Launched in 2021. It and Landsat 8 now take turns." },
];

const steps = years.length - 1;

/** Where to stop for people who'd rather not see movement: every year. */
export const stops = years.slice(1).map((_, index) => (index + 1) / steps);

/** Which year some place along the slider shows, switching halfway through each change. */
export const yearAt = (place: number) => Math.min(steps, Math.max(0, Math.round(place * steps)));

export interface Blend {
  /** The year showing, and the one coming. */
  from: number;
  to: number;
  /** How much of the coming one shows, from 0 to 1. */
  mix: number;
}

/** What to show at some place along the slider, from 0 to 1: each year holds, then quickly fades to the next. */
export function blendAt(place: number): Blend {
  const along = Math.min(steps, Math.max(0, place * steps));
  const from = Math.min(steps - 1, Math.floor(along));
  const share = Math.min(1, Math.max(0, (along - from - 0.35) / 0.3));
  return { from, to: from + 1, mix: share * share * (3 - 2 * share) };
}
