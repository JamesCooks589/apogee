import type { Stage } from "./Player";

/**
 * Where a module is, seen from above with the front of the station on the left. angle is the way
 * it points from the hub at the front of Tianhe, in degrees, with 90 towards the bottom. away is
 * how far it still has to come, in metres.
 */
export interface Placed {
  angle: number;
  away: number;
}

export interface Layout {
  wentian: Placed | undefined;
  mengtian: Placed | undefined;
  /** How far the visiting crew ship and cargo ship still have to come, if they're on their way. */
  shenzhou: number | undefined;
  tianzhou: number | undefined;
  /** Which module is arriving or being moved, to pick it out. */
  moving: "wentian" | "mengtian" | "visitors" | undefined;
}

export const stages: (Stage & { when: string })[] = [
  {
    when: "April 2021",
    title: "Tianhe.",
    text: "The core module, where the crew live. The rest docks at the round hub on its front.",
  },
  {
    when: "July 2022",
    title: "Wentian arrives.",
    text: "The first laboratory docks head-on, at the front of the hub.",
  },
  {
    when: "September 2022",
    title: "Swung round.",
    text: "A small arm on Wentian swings it to a port on the side, leaving the front free again.",
  },
  {
    when: "October 2022",
    title: "Mengtian arrives.",
    text: "The second laboratory docks at the front in the same way.",
  },
  {
    when: "November 2022",
    title: "A T shape.",
    text: "Swung round to the other side, it completes the station.",
  },
  {
    when: "Since then",
    title: "Visitors.",
    text: "Crew ships dock at the front or underneath, and cargo ships at the back.",
  },
];

const FRONT = 180;
const STARBOARD = 90;
const PORT = 270;
/** How far off the arrivals start, out of view. */
const FAR = 45;
const NEAR = 30;

const steps = stages.length - 1;

/** Where to stop for people who'd rather not see movement: the end of each step. */
export const stops = stages.slice(1).map((_, index) => (index + 1) / steps);

/** Which stage some place along the slider shows, counting a move as the stage it leads to. */
export const stageAt = (place: number) =>
  Math.min(steps, Math.max(0, Math.ceil(place * steps - 1e-6)));

/** Each move waits a little at either end, so there's a moment to see where it started. */
const progress = (place: number, step: number) => {
  const share = Math.min(1, Math.max(0, (place * steps - step - 0.15) / 0.7));
  return share * share * (3 - 2 * share);
};

/** Everything's position at some place along the slider, from 0 to 1. */
export function layoutAt(place: number): Layout {
  const [arrive, swing, second, turn, visit] = [0, 1, 2, 3, 4].map((step) => progress(place, step));
  const step = Math.min(steps - 1, Math.floor(place * steps));
  const isMoving = place > 0 && place < 1;
  return {
    wentian:
      arrive! > 0
        ? { angle: FRONT + (STARBOARD - FRONT) * swing!, away: FAR * (1 - arrive!) }
        : undefined,
    mengtian:
      second! > 0
        ? { angle: FRONT + (PORT - FRONT) * turn!, away: FAR * (1 - second!) }
        : undefined,
    shenzhou: visit! > 0 ? NEAR * (1 - visit!) : undefined,
    tianzhou: visit! > 0 ? NEAR * (1 - visit!) : undefined,
    moving: !isMoving ? undefined : step < 2 ? "wentian" : step < 4 ? "mengtian" : "visitors",
  };
}
