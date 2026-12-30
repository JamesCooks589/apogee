import type { ComponentType } from "react";
import { WEBB } from "../deepspace/ids";
import type { Moment } from "../deepspace/schedule";
import type { Telemetry } from "../satellites/telemetry";
import type { Clock } from "../scene/clock";

export interface StoryProps {
  clock: Clock;
  /** The catalogue number of the satellite it was opened from, for a story shared by more than one. */
  id?: number;
  /** How high and fast it is now, and where. Undefined for anything that isn't circling the Earth. */
  measure: () => Telemetry | undefined;
  /** How far away a spacecraft beyond that is, in km. */
  distance?: () => number | undefined;
  /** What Webb is scheduled to look at. */
  moment?: Moment;
  /** Leave the story to fly alongside it. */
  onApproach: () => void;
}

/** Where a story also lives as a page of its own, readable without JavaScript. */
export interface StoryAddress {
  /** Its address is /story/ and this. */
  slug: string;
  /** A satellite's catalogue number, or a spacecraft's slug, for links back to the globe. */
  target: number | string;
  /** For search results and link previews. */
  description: string;
  /** The picture for link previews, in public/stories, as in a StoryPicture's file. */
  preview: string;
  /** What to keep in view where the preview is cropped, as in object-position. */
  focus?: string;
}

export interface Story {
  title: string;
  page: StoryAddress;
  load: () => Promise<ComponentType<StoryProps>>;
}

/** Landsat 8 and 9 share a story. */
const LANDSAT: Story = {
  title: "The story of Landsat",
  page: {
    slug: "landsat",
    target: 49260,
    description:
      "Since 1972 there has always been a Landsat photographing the land: the longest record of Earth from space. Every picture is free for anyone to download.",
    preview: "landsat/launch",
    focus: "50% 30%",
  },
  load: () => import("./LandsatStory").then(({ LandsatStory }) => LandsatStory),
};

/** Pages about their history, by a satellite's catalogue number or a spacecraft's Horizons number. */
export const stories: Record<number, Story> = {
  [WEBB]: {
    title: "The story of Webb",
    page: {
      slug: "webb",
      target: "webb",
      description:
        "A telescope too big for any rocket, so it was folded up to fit. Then it had to unfold itself, far beyond the reach of anyone who could help.",
      preview: "webb/mirror",
    },
    load: () => import("./WebbStory").then(({ WebbStory }) => WebbStory),
  },
  20580: {
    title: "The story of Hubble",
    page: {
      slug: "hubble",
      target: 20580,
      description:
        "It reached space with a flawed mirror, and its pictures came out blurred. Then astronauts went up and fixed it.",
      preview: "hubble/closeup",
    },
    load: () => import("./HubbleStory").then(({ HubbleStory }) => HubbleStory),
  },
  25867: {
    title: "The story of Chandra",
    page: {
      slug: "chandra",
      target: 25867,
      description:
        "The hottest, most violent places in the universe shine in X-rays, and X-rays can’t get through our air. So this telescope was sent a third of the way to the Moon to see them.",
      preview: "chandra/release",
      focus: "80% 40%",
    },
    load: () => import("./ChandraStory").then(({ ChandraStory }) => ChandraStory),
  },
  39084: LANDSAT,
  49260: LANDSAT,
  48274: {
    title: "The story of Tiangong",
    page: {
      slug: "tiangong",
      target: 48274,
      description:
        "China’s space station, put together in 18 months. Its name means “heavenly palace”, and it took China thirty years of careful steps to build.",
      preview: "tiangong/rear",
      focus: "50% 80%",
    },
    load: () => import("./TiangongStory").then(({ TiangongStory }) => TiangongStory),
  },
  25544: {
    title: "The story of the space station",
    page: {
      slug: "space-station",
      target: 25544,
      description:
        "It was too big to launch, so it was built in orbit, one piece at a time. Somebody has been home ever since 2000.",
      preview: "station/docked",
    },
    load: () => import("./StationStory").then(({ StationStory }) => StationStory),
  },
};

/** Each story once, with its page. */
export const storyPages: Story[] = [...new Set(Object.values(stories))];

/** Where a story's own page is, from the site's root, for a satellite's number or a spacecraft's slug. */
export function storyAddress(target: number | string): string | undefined {
  const story =
    typeof target === "number"
      ? stories[target]
      : storyPages.find(({ page }) => page.target === target);
  return story && `story/${story.page.slug}`;
}
