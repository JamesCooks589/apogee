import type { Stage } from "./Player";

/** How far each part has unfolded, from 0 when it left the ground to 1. */
export interface Unfolded {
  panels: number;
  fore: number;
  aft: number;
  tower: number;
  flap: number;
  left: number;
  right: number;
  layers: number;
  tripod: number;
  leftWing: number;
  rightWing: number;
}

export interface Step extends Stage {
  when: string;
  /** What moves, and when during the step it starts and ends. */
  moves: Partial<Record<keyof Unfolded, [number, number]>>;
}

/** How Webb unfolded, in the order it happened. */
export const steps: Step[] = [
  {
    when: "25 December 2021",
    title: "Folded up",
    text: "This is how it left the ground. The sunshield is packed onto two upright frames, front and back, and the mirror’s sides are folded back.",
    moves: {},
  },
  {
    when: "25 December 2021",
    title: "Power",
    text: "The solar panels opened by themselves, 29 minutes after launch. People on the ground started every step after that.",
    moves: { panels: [0, 0.75] },
  },
  {
    when: "28 December 2021",
    title: "The frames come down",
    text: "First the front one, then the back. They carry the folded sunshield.",
    moves: { fore: [0, 0.45], aft: [0.4, 0.85] },
  },
  {
    when: "29 December 2021",
    title: "Standing up",
    text: "A tower lifted the telescope 1.2 metres, away from the warm half of the spacecraft. It took more than six hours.",
    moves: { tower: [0, 0.8] },
  },
  {
    when: "30 December 2021",
    title: "A flap at the back",
    text: "Sunlight pushes on something this big. The flap balances the push, so Webb needs less fuel to hold still.",
    moves: { flap: [0, 0.7] },
  },
  {
    when: "31 December 2021",
    title: "Out to the sides",
    text: "Two arms slid out and pulled the sunshield with them. First, 107 catches had to let go of it, and every one did.",
    moves: { left: [0, 0.5], right: [0.4, 0.9] },
  },
  {
    when: "3 to 4 January 2022",
    title: "Five layers",
    text: "Motors and cables pulled the layers apart and stretched them tight. Each is about as thin as a human hair.",
    moves: { layers: [0, 0.85] },
  },
  {
    when: "5 January 2022",
    title: "The second mirror",
    text: "It swung out on its tripod, to catch the light from the big mirror. “We actually have a telescope,” said the project’s manager.",
    moves: { tripod: [0, 0.85] },
  },
  {
    when: "7 January 2022",
    title: "One side of the mirror",
    text: "Three of the 18 gold segments, turning into place together.",
    moves: { leftWing: [0, 0.8] },
  },
  {
    when: "8 January 2022",
    title: "And the other",
    text: "The last big piece latched two weeks after launch, with Webb more than a million kilometres from home.",
    moves: { rightWing: [0, 0.8] },
  },
];

/** Which step some place on the slider belongs to, and how far along that one is. */
export function stepAt(place: number): { index: number; progress: number } {
  const along = place * steps.length;
  const index = Math.min(steps.length - 1, Math.floor(along + 1e-9));
  return { index, progress: Math.min(1, along - index) };
}

/** Where to stop for each step to have just finished. */
export const stops = steps.map((_, index) => (index + 0.95) / steps.length).concat(1);

/** Starting and stopping gently. */
const smooth = (value: number) => {
  const held = Math.min(1, Math.max(0, value));
  return held * held * (3 - 2 * held);
};

/** How unfolded everything is at some place along the slider, from 0 to 1. */
export function unfoldedAt(place: number): Unfolded {
  const now = stepAt(place);
  const of = (part: keyof Unfolded) => {
    const index = steps.findIndex(({ moves }) => part in moves);
    if (index !== now.index) return index < now.index ? 1 : 0;
    const [start, end] = steps[index]!.moves[part]!;
    return smooth((now.progress - start) / (end - start));
  };
  return {
    panels: of("panels"),
    fore: of("fore"),
    aft: of("aft"),
    tower: of("tower"),
    flap: of("flap"),
    left: of("left"),
    right: of("right"),
    layers: of("layers"),
    tripod: of("tripod"),
    leftWing: of("leftWing"),
    rightWing: of("rightWing"),
  };
}
