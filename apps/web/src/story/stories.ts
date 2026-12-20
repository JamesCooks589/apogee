import type { ComponentType } from "react";
import type { Clock } from "../scene/clock";

export interface StoryProps {
  clock: Clock;
  /** How high it was when the story was opened, in kilometres. */
  height: number | undefined;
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
};
