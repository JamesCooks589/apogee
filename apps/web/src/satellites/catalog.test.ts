import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { readCatalog, type CatalogFile } from "./catalog";

const file = JSON.parse(
  readFileSync(new URL("../../public/data/catalog.json", import.meta.url), "utf8"),
) as CatalogFile;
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

it("spots docked spacecraft, and shows codes it doesn't know", () => {
  const entries = readCatalog({
    fetchedAt: "",
    satellites: [[1, "", "UNK", "XYZ", "?", "25544", "", "", 0, "", ""]],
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
    status: undefined,
    dockedTo: 25544,
  });
});
