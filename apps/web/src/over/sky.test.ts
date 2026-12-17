import { ecfToLookAngles, eciToEcf, gstime, propagate } from "satellite.js";
import { expect, it } from "vitest";
import { EARTH_RADIUS_KM } from "../satellites/keyframe";
import { toSatrec } from "../satellites/snapshot";
import { sunDirection } from "../scene/sky";
import { findPasses } from "./passes";
import { compass, horizonAt, lookAt, sunAt, sunHeight } from "./sky";

/** The space station's orbit as CelesTrak had it on 14 December 2026. */
const station = toSatrec([
  25544,
  "ISS (ZARYA)",
  "1998-067A",
  "2026-12-14T05:25:08.403744",
  15.49870566,
  0.0007114,
  51.6312,
  129.0423,
  127.3664,
  232.7974,
  0.00010829254,
  0.00005703,
  0,
]);
const johannesburg = { latitude: -26.2, longitude: 28.05 };
const london = { latitude: 51.5, longitude: -0.12 };
const noon = Date.parse("2026-12-16T12:00:00Z");
const DAY = 24 * 60 * 60 * 1000;

it.each([johannesburg, london])("looks the same way as satellite.js from %o", (place) => {
  for (let time = noon; time < noon + DAY / 8; time += 600_000) {
    const { position } = propagate(station, new Date(time))!;
    const radians = {
      latitude: (place.latitude * Math.PI) / 180,
      longitude: (place.longitude * Math.PI) / 180,
      height: 0,
    };
    const expected = ecfToLookAngles(radians, eciToEcf(position, gstime(new Date(time))));
    const [x, y, z] = [position.x, position.z, -position.y].map((km) => km / EARTH_RADIUS_KM);
    const look = lookAt(horizonAt(place, time), { x: x!, y: y!, z: z! });
    expect(look.elevation).toBeCloseTo((expected.elevation * 180) / Math.PI, 1);
    expect(Math.cos((look.azimuth * Math.PI) / 180 - expected.azimuth)).toBeCloseTo(1, 5);
  }
});

it("has the Sun where the scene does, and high at noon in summer", () => {
  const sun = sunAt(noon);
  expect(sunDirection(noon).distanceTo(sun)).toBeCloseTo(0);
  // Noon in Johannesburg is about ten past ten, Greenwich time.
  const time = Date.parse("2026-12-16T10:10:00Z");
  expect(sunHeight(horizonAt(johannesburg, time), sunAt(time))).toBeCloseTo(87, 0);
  expect(sunHeight(horizonAt(london, time), sunAt(time))).toBeLessThan(15);
});

// Worked out with Skyfield, which shares none of this code.
it.each([
  {
    place: johannesburg,
    from: "2026-12-24T12:00:00Z",
    start: ["2026-12-24T18:58:41Z", 204.8],
    highest: 32.8,
    end: ["2026-12-24T19:01:08Z", 167.2],
    fades: true,
  },
  {
    place: johannesburg,
    from: "2026-12-25T12:00:00Z",
    start: ["2026-12-25T18:10:48Z", 188.5],
    highest: 20.3,
    end: ["2026-12-25T18:14:41Z", 108.4],
    fades: true,
  },
  {
    place: london,
    from: "2026-12-16T20:00:00Z",
    start: ["2026-12-17T04:53:25Z", 122],
    highest: 18.3,
    end: ["2026-12-17T04:55:04Z", 94.8],
    fades: false,
  },
] as const)("finds the pass after $from that Skyfield does", (expected) => {
  const from = Date.parse(expected.from);
  const [pass] = findPasses(station, 7, expected.place, from, from + DAY);
  expect(pass!.satellite).toBe(7);
  for (const [moment, [time, azimuth]] of [
    [pass!.start, expected.start],
    [pass!.end, expected.end],
  ] as const) {
    // Steps are 5 seconds apart, and the edge of Earth's shadow is a matter of definition.
    expect(Math.abs(moment.time - Date.parse(time))).toBeLessThan(12_000);
    expect(Math.abs(moment.azimuth - azimuth)).toBeLessThan(5);
  }
  expect(Math.abs(pass!.highest.elevation - expected.highest)).toBeLessThan(2);
  expect(pass!.fades).toBe(expected.fades);
});

it("finds none where the station never gets above the horizon", () => {
  const pole = { latitude: 89, longitude: 0 };
  expect(findPasses(station, 0, pole, noon, noon + 2 * DAY)).toEqual([]);
});

it("names directions", () => {
  expect([0, 44, 91, 180, 226, 270, 315, 350].map(compass)).toEqual([
    "north",
    "north-east",
    "east",
    "south",
    "south-west",
    "west",
    "north-west",
    "north",
  ]);
});
