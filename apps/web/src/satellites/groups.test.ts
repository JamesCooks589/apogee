import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { readCatalog, type CatalogFile } from "./catalog";
import type { SatelliteInfo } from "./createSatellites";
import {
  countOrbits,
  findGroup,
  groupOf,
  groups,
  groupSatellites,
  isFleet,
  isListed,
  reachOf,
} from "./groups";
import type { Snapshot } from "./snapshot";

const read = (file: string) =>
  JSON.parse(readFileSync(new URL(`../../public/data/${file}`, import.meta.url), "utf8"));
const { satellites: rows } = read("satellites.json") as Snapshot;
const catalog = readCatalog(read("catalog.json") as CatalogFile);
const info = {
  count: rows.length,
  orbitCounts: [0, 0, 0, 0],
  details: (satellite: number) => ({
    noradId: rows[satellite]![0],
    name: rows[satellite]![1],
    meanMotion: rows[satellite]![4],
    eccentricity: rows[satellite]![5],
    orbit: rows[satellite]![4] > 11 ? 0 : 1,
  }),
} as SatelliteInfo;
const grouping = groupSatellites(info, catalog);
const indexOf = (id: string) => groups.findIndex((group) => group.id === id);

it.each([
  ["STARLINK-1008", "internet"],
  ["CXO", "science"],
  ["ISS (ZARYA)", "stations"],
  ["GOES 18", "weather"],
  ["WGS F1 (USA 195)", "military"],
  ["LAGEOS 1", "earth"],
])("puts %s in %s", (name, id) => {
  const row = rows.find((satellite) => satellite[1] === name)!;
  expect(groups[groupOf(row[0], row[1], catalog.get(row[0]))]!.id).toBe(id);
});

it("keeps GPS with navigation, though the military runs it", () => {
  const gps = rows.filter((row) => row[1].startsWith("NAVSTAR"));
  const found = new Set(gps.map((row) => groupOf(row[0], row[1], catalog.get(row[0]))));
  expect([...found]).toEqual([indexOf("navigation")]);
});

it("puts every satellite in one group, and leaves none empty", () => {
  const weather = indexOf("weather");
  const shown = grouping.members(weather);
  const sum = (counts: number[]) => counts.reduce((total, count) => total + count, 0);
  const byPurpose = grouping.counts.filter((_, group) => !isFleet(group));
  expect(sum(byPurpose)).toBe(rows.length);
  expect(Math.min(...grouping.counts)).toBeGreaterThan(5);
  expect(shown.filter(Boolean)).toHaveLength(grouping.counts[weather]!);
  expect(sum(countOrbits(info, shown))).toBe(grouping.counts[weather]);
});

it("knows how far out a group goes", () => {
  expect(reachOf(info, grouping.members(indexOf("stations")))).toBeLessThan(1.1);
  const navigation = reachOf(info, grouping.members(indexOf("navigation")));
  expect(navigation).toBeGreaterThan(4);
  expect(navigation).toBeLessThan(7);
});

it("picks out a fleet by design, all of them Starlinks", () => {
  const fleet = indexOf("starlink-v2-mini");
  expect(isFleet(fleet)).toBe(true);
  const shown = grouping.members(fleet);
  expect(grouping.counts[fleet]).toBeGreaterThan(5000);
  expect(shown.filter(Boolean)).toHaveLength(grouping.counts[fleet]!);
  shown.forEach((isShown, satellite) => {
    if (isShown) expect(rows[satellite]![1]).toMatch(/^STARLINK/);
  });
});

it("picks out OneWeb's first generation by who runs them and what they weigh", () => {
  const fleet = indexOf("oneweb");
  expect(isFleet(fleet)).toBe(true);
  expect(isListed(fleet)).toBe(true);
  expect(grouping.counts[fleet]).toBeGreaterThan(500);
  grouping.members(fleet).forEach((isShown, satellite) => {
    if (isShown) expect(rows[satellite]![1]).toMatch(/^ONEWEB/);
  });
});

it("picks out the small fleets by their models, and keeps them out of the list", () => {
  const tdrs = indexOf("tdrs");
  expect(isFleet(tdrs)).toBe(true);
  expect(isListed(tdrs)).toBe(false);
  expect(isListed(indexOf("starlink-v2-mini"))).toBe(true);
  // Both generations.
  expect(grouping.counts[tdrs]).toBe(8);
  expect(grouping.counts[indexOf("cygnss")]).toBe(7);
});

it.each([
  ["v2 mini", "starlink-v2-mini"],
  ["OneWeb", "oneweb"],
  ["Internet", "internet"],
  ["tv", "communications"],
  ["telescope", "science"],
  ["space station", "stations"],
  ["spy", "military"],
])("finds the group for %s", (text, id) => {
  expect(findGroup(text)).toBe(indexOf(id));
});

it.each(["", "t", "te", "hubble", "starlink"])("finds no group for '%s'", (text) => {
  expect(findGroup(text)).toBeUndefined();
});
