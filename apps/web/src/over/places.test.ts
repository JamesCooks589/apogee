import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { nameOfPlace, readTowns, searchTowns, townOfZone } from "./places";

const towns = readTowns(
  JSON.parse(readFileSync(new URL("../../public/places.json", import.meta.url), "utf8")),
);

it.each([
  ["Africa/Johannesburg", "Johannesburg", "South Africa"],
  ["America/New_York", "New York", "United States"],
  ["America/Argentina/Buenos_Aires", "Buenos Aires", "Argentina"],
  ["Asia/Calcutta", "Kolkata", "India"],
  ["Europe/Copenhagen", "Copenhagen", "Denmark"],
  ["America/Sao_Paulo", "São Paulo", "Brazil"],
  ["America/Jamaica", "Kingston", "Jamaica"],
])("guesses a town from %s", (zone, name, country) => {
  const town = townOfZone(towns, zone);
  expect(town?.name).toBe(name);
  expect(town?.where).toContain(country);
});

it("doesn't guess from a time zone that isn't a place", () => {
  expect(townOfZone(towns, "Etc/UTC")).toBeUndefined();
  expect(townOfZone(towns, "")).toBeUndefined();
});

it("searches without needing accents, biggest first", () => {
  expect(searchTowns(towns, "sao pa", 3)[0]!.name).toBe("São Paulo");
  expect(searchTowns(towns, "Cape Town, South Africa", 3)[0]!.where).toBe("South Africa");
  expect(searchTowns(towns, "york", 5).map(({ name }) => name)).toContain("New York");
  expect(searchTowns(towns, "portland", 5)[0]!.where).toBe("Oregon, United States");
  expect(searchTowns(towns, " ", 5)).toEqual([]);
});

it("names a spot after the nearest town, or where it is when there's none", () => {
  expect(nameOfPlace(towns, { latitude: -33.95, longitude: 18.5 })).toBe("Near Cape Town");
  expect(nameOfPlace(towns, { latitude: -40, longitude: -20.04 })).toBe("40.0° S, 20.0° W");
});
