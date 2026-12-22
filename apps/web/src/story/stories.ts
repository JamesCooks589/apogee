import type { ComponentType } from "react";
import { WEBB } from "../deepspace/crafts";
import type { Moment } from "../deepspace/schedule";
import type { Telemetry } from "../satellites/telemetry";
import type { Clock } from "../scene/clock";

export interface StoryProps {
  clock: Clock;
  /** How high and fast it is now, and where. Undefined for anything that isn't circling the Earth. */
  measure: () => Telemetry | undefined;
  /** How far away a spacecraft beyond that is, in km. */
  distance?: () => number | undefined;
  /** What Webb is scheduled to look at. */
  moment?: Moment;
  /** Leave the story to fly alongside it. */
  onApproach: () => void;
}

export interface Story {
  title: string;
  load: () => Promise<ComponentType<StoryProps>>;
}

/** Pages about their history, by a satellite's catalogue number or a spacecraft's Horizons number. */
export const stories: Record<number, Story> = {
  [WEBB]: {
    title: "The story of Webb",
    load: () => import("./WebbStory").then(({ WebbStory }) => WebbStory),
  },
  20580: {
    title: "The story of Hubble",
    load: () => import("./HubbleStory").then(({ HubbleStory }) => HubbleStory),
  },
  25867: {
    title: "The story of Chandra",
    load: () => import("./ChandraStory").then(({ ChandraStory }) => ChandraStory),
  },
  48274: {
    title: "The story of Tiangong",
    load: () => import("./TiangongStory").then(({ TiangongStory }) => TiangongStory),
  },
  25544: {
    title: "The story of the space station",
    load: () => import("./StationStory").then(({ StationStory }) => StationStory),
  },
};
