import type { ComponentType } from "react";
import type { Telemetry } from "../satellites/telemetry";
import type { Clock } from "../scene/clock";

export interface StoryProps {
  clock: Clock;
  /** How high and fast it is now, and where. */
  measure: () => Telemetry | undefined;
  /** Leave the story to fly alongside it. */
  onApproach: () => void;
}

export interface Story {
  title: string;
  load: () => Promise<ComponentType<StoryProps>>;
}

/** Satellites with a page about their history, by catalogue number. */
export const stories: Record<number, Story> = {
  20580: {
    title: "The story of Hubble",
    load: () => import("./HubbleStory").then(({ HubbleStory }) => HubbleStory),
  },
  25544: {
    title: "The story of the space station",
    load: () => import("./StationStory").then(({ StationStory }) => StationStory),
  },
};
