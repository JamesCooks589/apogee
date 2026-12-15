import { expect, it } from "vitest";
import { constellationAt } from "./constellations";

it.each([
  ["Betelgeuse", 88.79, 7.41, "Orion"],
  ["Vega", 279.23, 38.78, "Lyra"],
  ["Polaris", 37.95, 89.26, "Ursa Minor"],
  ["Sigma Octantis", 317.2, -88.96, "Octans"],
  ["the centre of the Milky Way", 266.42, -29.01, "Sagittarius"],
  ["Andromeda Galaxy", 10.68, 41.27, "Andromeda"],
  ["Alpha Centauri", 219.9, -60.83, "Centaurus"],
])("finds %s", (_, ra, dec, name) => {
  expect(constellationAt(ra, dec).startsWith(name)).toBe(true);
});

it("covers the whole sky", () => {
  for (let ra = 0; ra < 360; ra += 5) {
    for (let dec = -90; dec <= 90; dec += 5) expect(constellationAt(ra, dec)).toBeTruthy();
  }
});
