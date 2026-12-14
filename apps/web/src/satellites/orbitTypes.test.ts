import { expect, it } from "vitest";
import { classifyOrbit, orbitTypes } from "./orbitTypes";

it.each([
  ["the ISS", 15.5, 0.0007, "Low"],
  ["a GPS satellite", 2.01, 0.012, "Medium"],
  ["a TV satellite", 1.0, 0.0002, "Geosynchronous"],
  ["a Molniya satellite", 2.01, 0.72, "Highly elliptical"],
])("recognises the orbit of %s", (_, meanMotion, eccentricity, expected) => {
  expect(orbitTypes[classifyOrbit(meanMotion, eccentricity)]!.name).toBe(expected);
});
