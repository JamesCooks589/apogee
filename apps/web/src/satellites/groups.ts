import { describe } from "./about";
import type { CatalogEntry } from "./catalog";
import type { SatelliteInfo } from "./createSatellites";
import { fleets, models, smallFleets } from "./models";
import { EARTH_RADIUS_KM } from "./keyframe";
import { orbitFacts } from "./orbitFacts";
import { simplify } from "./search";

export interface Group {
  /** Used in links, such as ?show=navigation. */
  id: string;
  name: string;
  /** The purposes in about.ts that belong to it. */
  purposes: string[];
  /** Other words people might search for, in lower case. */
  words: string[];
  /** For a big fleet: which satellites belong to it, from what the catalogue says. */
  matches?: (entry: CatalogEntry) => boolean;
  /** For a small fleet: its satellites. It's only in the Filter list while it's shown. */
  noradIds?: number[];
}

/**
 * What visitors can filter by. Every satellite is in exactly one of the groups by purpose. The fleets
 * after them pick out satellites built to one design, from among those.
 */
export const groups: Group[] = [
  {
    id: "internet",
    name: "Internet and phones",
    words: ["internet", "broadband", "wifi", "phones", "mobile"],
    purposes: ["Internet", "Mobile phone signal", "Satellite phones"],
  },
  {
    id: "communications",
    name: "TV and communications",
    words: ["tv", "television", "communications", "radio", "broadcasting"],
    purposes: [
      "Communications",
      "TV and communications",
      "Radio",
      "Amateur radio",
      "Relay",
      "Short messages",
      "Connected cars",
      "Tracking",
    ],
  },
  {
    id: "navigation",
    name: "Navigation",
    words: ["navigation", "gps", "satnav", "glonass", "galileo", "beidou", "positioning"],
    purposes: ["Navigation"],
  },
  {
    id: "weather",
    name: "Weather",
    words: ["weather", "forecast", "storms", "meteorology"],
    purposes: ["Weather", "Weather and climate"],
  },
  {
    id: "earth",
    name: "Watching Earth",
    words: ["earth", "photos", "pictures", "cameras", "imaging", "climate", "observation"],
    purposes: [
      "Earth photos",
      "Earth science",
      "Radar pictures",
      "Measuring Earth",
      "Finding gas leaks",
      "Finding wildfires",
      "Finding radio signals",
      "Ship tracking",
    ],
  },
  {
    id: "science",
    name: "Space science",
    words: ["science", "telescopes", "astronomy", "observatories"],
    purposes: ["Astronomy", "Space science", "Watching the Sun", "Biology", "Weightlessness"],
  },
  {
    id: "stations",
    name: "Space stations and visitors",
    words: ["crew", "astronauts", "people", "cargo", "space stations"],
    purposes: ["Space station", "Human spaceflight", "Carrying crew", "Carrying cargo"],
  },
  {
    id: "military",
    name: "Military and secret",
    words: ["military", "secret", "spy", "spies", "defence", "defense", "army"],
    purposes: ["Military communications", "Missile warning", "Purpose not published"],
  },
  { id: "other", name: "Everything else", words: [], purposes: [] },
  ...fleets.map(({ slug, name, words, matches }) => ({
    id: slug,
    name,
    words,
    purposes: [],
    matches,
  })),
  ...smallFleets.map(({ slug, name, words, files }) => ({
    id: slug,
    name,
    words,
    purposes: [],
    noradIds: Object.entries(models)
      .filter(([, { file }]) => files.includes(file))
      .map(([noradId]) => Number(noradId)),
  })),
];

/** Whether it's a fleet, picked out by design, rather than a group by purpose. */
export const isFleet = (group: number) =>
  groups[group]?.matches !== undefined || groups[group]?.noradIds !== undefined;

/** Whether it's in the Filter list when it isn't the one shown. */
export const isListed = (group: number) => groups[group]?.noradIds === undefined;

const indexOf = (id: string) => groups.findIndex((group) => group.id === id);
const MILITARY = indexOf("military");
const OTHER = indexOf("other");
/** The military runs some of these, GPS above all, but they're better known for what they do. */
const PUBLIC = new Set(["navigation", "weather", "science", "stations"].map(indexOf));

const byPurpose = new Map(
  groups.flatMap(({ purposes }, index) => purposes.map((purpose) => [purpose, index] as const)),
);

/** Which group a satellite is in, as an index into groups. */
export function groupOf(noradId: number, name: string, entry: CatalogEntry | undefined): number {
  const purpose = describe(noradId, name, entry)?.purpose ?? "";
  // A satellite with two jobs, such as "Communications and weather", goes by the first.
  const group = byPurpose.get(purpose) ?? byPurpose.get(purpose.split(" and ")[0]!) ?? OTHER;
  return entry?.operatorClass === "D" && !PUBLIC.has(group) ? MILITARY : group;
}

/** The group a search is asking for, such as "weather" or "tele", if there is one. */
export function findGroup(text: string): number | undefined {
  const query = simplify(text);
  if (query.length < 2) return undefined;
  const index = groups.findIndex(({ words }) =>
    // Two letters only count as a whole word, so "tv" works but "te" isn't telescopes.
    words.some((word) => (query.length > 2 ? word.startsWith(query) : word === query)),
  );
  return index === -1 ? undefined : index;
}

export interface Grouping {
  /** How many are in each group, in the order of groups. */
  counts: number[];
  /** 1 for every satellite in the group, and 0 for the rest. */
  members: (group: number) => Uint8Array<ArrayBuffer>;
}

export function groupSatellites(
  satellites: SatelliteInfo,
  catalog: Map<number, CatalogEntry>,
): Grouping {
  const all = Uint8Array.from({ length: satellites.count }, (_, satellite) => {
    const { noradId, name } = satellites.details(satellite);
    return groupOf(noradId, name, catalog.get(noradId));
  });
  const entries = Array.from({ length: satellites.count }, (_, satellite) =>
    catalog.get(satellites.details(satellite).noradId),
  );
  const members = (group: number): Uint8Array<ArrayBuffer> => {
    const { matches, noradIds } = groups[group] ?? {};
    if (noradIds) {
      return Uint8Array.from({ length: satellites.count }, (_, satellite) =>
        noradIds.includes(satellites.details(satellite).noradId) ? 1 : 0,
      );
    }
    if (!matches) return all.map((own) => (own === group ? 1 : 0));
    return Uint8Array.from(entries, (entry) => (entry && matches(entry) ? 1 : 0));
  };
  const counts = groups.map((_, group) =>
    isFleet(group) ? members(group).reduce((sum, value) => sum + value, 0) : 0,
  );
  for (const group of all) counts[group]!++;
  return { counts, members };
}

/** Satellites of each orbit type among those shown, in the order of orbitTypes. */
export function countOrbits(satellites: SatelliteInfo, shown: Uint8Array): number[] {
  const counts = satellites.orbitCounts.map(() => 0);
  shown.forEach((isShown, satellite) => {
    if (isShown) counts[satellites.details(satellite).orbit]!++;
  });
  return counts;
}

/** A few satellites in a group can be much farther out than the rest. */
const MOST = 0.85;

/** How far from Earth's centre most of these satellites go, in Earth radii. */
export function reachOf(satellites: SatelliteInfo, shown: Uint8Array): number {
  const heights: number[] = [];
  shown.forEach((isShown, satellite) => {
    if (!isShown) return;
    const { meanMotion, eccentricity } = satellites.details(satellite);
    heights.push(orbitFacts(meanMotion, eccentricity).apogee);
  });
  heights.sort((a, b) => a - b);
  return 1 + (heights[Math.floor((heights.length - 1) * MOST)] ?? 0) / EARTH_RADIUS_KM;
}
