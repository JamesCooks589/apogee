import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { describe as describeSatellite, purposeByName } from "./about";
import { readCatalog, type CatalogFile } from "./catalog";
import type { Snapshot } from "./snapshot";

const read = (file: string) =>
  JSON.parse(readFileSync(new URL(`../../public/data/${file}`, import.meta.url), "utf8"));
const { satellites } = read("satellites.json") as Snapshot;
const catalog = readCatalog(read("catalog.json") as CatalogFile);

const about = (name: string) => {
  const row = satellites.find((satellite) => satellite[1] === name)!;
  return describeSatellite(row[0], row[1], catalog.get(row[0]));
};

it.each([
  ["CXO", "Astronomy"],
  ["HST", "Astronomy"],
  ["STARLINK-1008", "Internet"],
  ["GOES 18", "Weather"],
  ["LAGEOS 1", "Measuring Earth"],
  ["CREW DRAGON 13", "Carrying crew"],
  // These have left GCAT's list of working satellites.
  ["SWAS", "Astronomy"],
  ["GAOFEN-9 01", "Earth photos"],
  // These were never satellites of their own.
  ["FREGAT R/B", "Used rocket"],
  ["SZ-21 MODULE", "Human spaceflight"],
])("knows what %s is for", (name, purpose) => {
  expect(about(name)?.purpose).toBe(purpose);
});

it("tells Russia's navigation satellites from its other Cosmos ones", () => {
  const cosmos = satellites.filter((row) => row[1].startsWith("COSMOS"));
  const texts = new Set(cosmos.map((row) => about(row[1])?.text));
  expect([...texts].some((text) => text?.includes("GLONASS"))).toBe(true);
  expect([...texts].some((text) => text?.includes("rarely says"))).toBe(true);
});

it("joins two jobs, and says when it's military", () => {
  const entry = {
    ...catalog.get(20580)!,
    categories: ["SIG", "IMG"],
    operatorClass: "D",
  };
  const { purpose, text } = describeSatellite(1, "SOMETHING", entry)!;
  expect(purpose).toBe("Finding radio signals and earth photos");
  expect(text).toBe(
    "Picks up and locates radio signals. Takes pictures of the ground. Run for the military.",
  );
});

it("admits when nobody has said", () => {
  expect(describeSatellite(1, "OBJECT A", undefined)).toBeUndefined();
});

it("covers nearly every satellite", () => {
  const known = satellites.filter((row) => describeSatellite(row[0], row[1], catalog.get(row[0])));
  expect(known.length / satellites.length).toBeGreaterThan(0.998);
});

it("knows the biggest families before the catalogue loads", () => {
  expect(purposeByName(44713, "STARLINK-1007")).toBe("Internet");
  expect(purposeByName(1, "COSMOS 2456")).toBeUndefined();
});
