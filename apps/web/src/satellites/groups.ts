import { describe } from "./about";
import type { CatalogEntry } from "./catalog";
import type { SatelliteInfo } from "./createSatellites";
import { EARTH_RADIUS_KM } from "./keyframe";
import { orbitFacts } from "./orbitFacts";

export interface Group {
  /** Used in links, such as ?show=navigation. */
  id: string;
  name: string;
  /** The purposes in about.ts that belong to it. */
  purposes: string[];
}

/** What visitors can filter by. Every satellite is in exactly one. */
export const groups: Group[] = [
  {
    id: "internet",
    name: "Internet and phones",
    purposes: ["Internet", "Mobile phone signal", "Satellite phones"],
  },
  {
    id: "communications",
    name: "TV and communications",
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
  { id: "navigation", name: "Navigation", purposes: ["Navigation"] },
  { id: "weather", name: "Weather", purposes: ["Weather", "Weather and climate"] },
  {
    id: "earth",
    name: "Watching Earth",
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
    purposes: ["Astronomy", "Space science", "Watching the Sun", "Biology", "Weightlessness"],
  },
  {
    id: "stations",
    name: "Space stations and visitors",
    purposes: ["Space station", "Human spaceflight", "Carrying crew", "Carrying cargo"],
  },
  {
    id: "military",
    name: "Military and secret",
    purposes: ["Military communications", "Missile warning", "Purpose not published"],
  },
  { id: "other", name: "Everything else", purposes: [] },
];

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
  const counts = groups.map(() => 0);
  for (const group of all) counts[group]!++;
  return { counts, members: (group) => all.map((own) => (own === group ? 1 : 0)) };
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
