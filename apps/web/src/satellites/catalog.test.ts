import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { readCatalog, type CatalogFile } from "./catalog";
import { addFleetShape, models } from "./models";
import type { Snapshot } from "./snapshot";

const read = (name: string) =>
  JSON.parse(readFileSync(new URL(`../../public/data/${name}`, import.meta.url), "utf8"));
const file = read("catalog.json") as CatalogFile;
const catalog = readCatalog(file);

it("puts names to the codes", () => {
  expect(catalog.get(20580)).toEqual({
    launchDate: "1990-04-24",
    launchSite: "Cape Canaveral, Florida",
    country: "United States",
    operator: "NASA Goddard Space Flight Center",
    maker: "Lockheed Missiles and Space Co.",
    mass: 10843,
    categories: ["AST"],
    operatorClass: "C",
    rocket: "Space Shuttle",
    design: undefined,
    designCode: "",
    stopped: undefined,
    status: "Operational",
    dockedTo: undefined,
  });
});

it("knows every code in the built-in copy", () => {
  const codes = new Set(file.satellites.flatMap(([, , site, owner]) => [site, owner]));
  const shown = new Set(
    [...catalog.values()].flatMap((entry) => [entry.launchSite, entry.country, entry.operator]),
  );
  expect([...codes].filter((code) => shown.has(code))).toEqual([]);
});

it("knows the design of every Starlink", () => {
  const { satellites } = read("satellites.json") as Snapshot;
  const starlinks = satellites.filter(([, name]) => name.startsWith("STARLINK"));
  expect(starlinks.length).toBeGreaterThan(10_000);
  const unknown = starlinks.filter(([id]) => catalog.has(id) && !catalog.get(id)?.design);
  expect(unknown).toEqual([]);
  expect(catalog.get(44714)?.design).toBe("V1.0, about 9 m wide");
});

it("gives each V2 Mini its fleet's shape, and no other Starlink", () => {
  const before = { ...models };
  try {
    const counts = new Map<string, number>();
    for (const [noradId, entry] of catalog) {
      const { designCode } = entry;
      addFleetShape(noradId, entry);
      const file = models[noradId]?.file;
      if (designCode && file) counts.set(designCode, (counts.get(designCode) ?? 0) + 1);
    }
    expect(counts.get("2MO")).toBeGreaterThan(1000);
    expect(counts.get("2M D")).toBeGreaterThan(100);
    expect(counts.has("1.5")).toBe(false);
    expect(counts.has("3")).toBe(false);
    // OneWeb's first generation, and nothing else.
    const onewebs = [...catalog].filter(([id]) => models[id]?.file === "models/oneweb.glb");
    expect(onewebs.length).toBeGreaterThan(600);
    for (const [, { operator }] of onewebs) expect(operator).toMatch(/OneWeb/);
    // The ones with a real model keep it.
    expect(models[25544]?.file).toBe("models/station.glb");
  } finally {
    for (const key of Object.keys(models)) if (!(key in before)) delete models[Number(key)];
  }
});

it("spots docked spacecraft, and shows codes it doesn't know", () => {
  const entries = readCatalog({
    fetchedAt: "",
    satellites: [[1, "", "UNK", "XYZ", "?", "25544", "", "", 0, "", "", "", 0, ""]],
  });
  expect(entries.get(1)).toEqual({
    launchDate: undefined,
    launchSite: undefined,
    country: "XYZ",
    operator: undefined,
    maker: undefined,
    mass: undefined,
    categories: [],
    operatorClass: "",
    rocket: undefined,
    design: undefined,
    designCode: "",
    stopped: undefined,
    status: undefined,
    dockedTo: 25544,
  });
});
