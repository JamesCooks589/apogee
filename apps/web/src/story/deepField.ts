import type { Stage } from "./Player";

/** The middle of the Hubble Deep Field, in degrees. The pictures from scripts/deep-field.mjs are all centred here. */
export const CENTRE = { ra: 189.19904, dec: 62.21686 };

const clamp = (value: number) => Math.min(1, Math.max(0, value));
/** The same, but starting and stopping gently. */
const smooth = (value: number) => clamp(value) ** 2 * (3 - 2 * clamp(value));

const RADIANS = Math.PI / 180;
/** How wide some angle is on a flat picture of the sky, where 1 is as far as the sky is away. */
export const spanOf = (degrees: number) => 2 * Math.tan((degrees * RADIANS) / 2);
const ARCSECOND = 1 / 3600;

/** How much sky the view starts with, the patch Hubble looked at with a margin, and the end. */
const WIDE = spanOf(50);
const PATCH = spanOf(205 * ARCSECOND);
const END = spanOf(44 * ARCSECOND);

/** Where along the slider it reaches the patch, and where Hubble has finished looking at it. */
export const ARRIVED = 0.58;
export const EXPOSED = 0.78;
/** How far Hubble's picture is turned from north. The view turns with it on the way. */
export const TURN = 23.807;

/** How wide and tall the pictures are on the sky. */
export const GROUND = [50, 12, 2.5, 0.45].map((scale) => spanOf(1200 * scale * ARCSECOND));
export const HUBBLE = spanOf(152.79 * ARCSECOND);
export const HUBBLE_SHAPE = 3100 / 3069;
/** Where the part it ends on is in Hubble's picture, and how big, as shares of its width. */
export const CORNER = { left: 0.02, top: 0.53 * HUBBLE_SHAPE, size: 0.39 };
/** The middle of the view at the end, from the middle of Hubble's picture. */
const END_SPOT = { x: 0.178 - 0.5, y: (0.728 - 0.5) * HUBBLE_SHAPE };

export interface View {
  /** How much sky fits across it. */
  span: number;
  /** In degrees, clockwise. */
  turn: number;
  /** What's in the middle, from the middle of Hubble's picture and in its directions. */
  x: number;
  y: number;
  /** How much of Hubble's ten days have gone by, from 0 to 1. */
  exposure: number;
}

/** What the view shows at some place along the slider, from 0 to 1. */
export function viewAt(place: number): View {
  const arriving = clamp(place / ARRIVED);
  const closing = smooth((place - EXPOSED) / (1 - EXPOSED));
  // By ratio, so it looks like a steady speed.
  const span = WIDE * (PATCH / WIDE) ** arriving * (END / PATCH) ** closing;
  // Straight for the spot it ends on, rather than off to the side and back.
  const aside = clamp((PATCH - span) / (PATCH - END));
  return {
    span,
    turn: -TURN * smooth(arriving),
    x: END_SPOT.x * HUBBLE * aside,
    y: END_SPOT.y * HUBBLE * aside,
    exposure: clamp((place - ARRIVED) / (EXPOSED - ARRIVED)),
  };
}

/** How strongly a picture shows: not until it covers most of the view. */
export const strengthOf = (picture: number, { span }: View) =>
  smooth(Math.log((1.05 * picture) / span) / Math.log(1.75));

/** How many times closer it is than at the start. */
export const closeness = ({ span }: View) => WIDE / span;

/** Where a star is on the same flat picture, east on the left, or undefined behind it. */
export function starAt(x: number, y: number, z: number): [number, number] | undefined {
  const [ra, dec] = [CENTRE.ra * RADIANS, CENTRE.dec * RADIANS];
  // The scene has north up and the March equinox along x.
  const ahead = x * Math.cos(ra) - z * Math.sin(ra);
  const depth = ahead * Math.cos(dec) + y * Math.sin(dec);
  if (depth < 0.2) return undefined;
  const east = -x * Math.sin(ra) - z * Math.cos(ra);
  const north = y * Math.cos(dec) - ahead * Math.sin(dec);
  return [-east / depth, -north / depth];
}

/** The same, from a position in degrees. */
export function skyAt(ra: number, dec: number): [number, number] | undefined {
  const [a, d] = [ra * RADIANS, dec * RADIANS];
  return starAt(Math.cos(d) * Math.cos(a), Math.sin(d), -Math.cos(d) * Math.sin(a));
}

/** The Plough, from the end of its handle to the far side of the bowl. */
export const PLOUGH = [
  [206.885, 49.313],
  [200.981, 54.925],
  [193.507, 55.96],
  [183.857, 57.033],
  [178.458, 53.695],
  [165.46, 56.382],
  [165.932, 61.751],
  [183.857, 57.033],
].map(([ra, dec]) => skyAt(ra!, dec!)!);

interface DeepStage extends Stage {
  /** Where on the slider it starts. */
  from: number;
}

export const stages: DeepStage[] = [
  {
    from: 0,
    title: "The sky above the Plough",
    text: "These are all the stars you could see here on a very dark night. The small square is where Hubble was pointed.",
  },
  {
    from: 0.17,
    title: "Closer than eyes can see",
    text: "From here on it’s a real photo, taken by a telescope on a mountain in New Mexico.",
  },
  {
    from: 0.5,
    title: "The empty patch",
    text: "Inside the square, the telescope on the ground picked up only a few faint smudges.",
  },
  {
    from: ARRIVED + 0.01,
    title: "Hubble looks for ten days",
    text: "It took 342 pictures of the same spot. Added together, they bring out fainter and fainter things.",
  },
  {
    from: EXPOSED,
    title: "Almost everything here is a galaxy",
    text: "The bright one with a cross of light on it is the odd one out. It’s a single star in our own galaxy, far closer than the rest.",
  },
];

export const stageAt = (place: number) => stages.findLast(({ from }) => place >= from)!;
