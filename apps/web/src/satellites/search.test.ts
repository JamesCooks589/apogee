import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { createSearch } from "./search";
import type { Snapshot } from "./snapshot";

const { satellites } = JSON.parse(
  readFileSync(new URL("../../public/data/satellites.json", import.meta.url), "utf8"),
) as Snapshot;
const search = createSearch(
  satellites.map((row) => row[1]),
  satellites.map((row) => row[0]),
);
const first = (text: string) => satellites[search(text).satellites[0]!]?.[1];

it.each([
  ["iss", "ISS (ZARYA)"],
  ["space station", "ISS (ZARYA)"],
  ["Hubble", "HST"],
  ["hst", "HST"],
  ["tiangong", "CSS (TIANHE)"],
  ["chandra", "CXO"],
  ["25544", "ISS (ZARYA)"],
  ["starlink 1008", "STARLINK-1008"],
  ["  Starlink-1008 ", "STARLINK-1008"],
  ["goes16", "GOES 16"],
])("finds %s", (text, name) => {
  expect(first(text)).toBe(name);
});

it("finds GPS satellites by the name people know", () => {
  expect(first("gps")).toMatch(/^NAVSTAR/);
  expect(search("gps").total).toBeGreaterThan(25);
});

it("shows a few and counts the rest", () => {
  const { satellites: shown, total } = search("starlink");
  expect(shown).toHaveLength(6);
  expect(total).toBeGreaterThan(5000);
});

it("finds nothing for nonsense, spaces or symbols", () => {
  for (const text of ["zzzzzz", "   ", "()*"]) {
    expect(search(text)).toEqual({ satellites: [], total: 0 });
  }
});
