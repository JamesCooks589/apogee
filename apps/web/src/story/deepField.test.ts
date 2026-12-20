import { expect, it } from "vitest";
import { nearestTown, readTowns } from "../over/places";
import {
  ARRIVED,
  CENTRE,
  EXPOSED,
  GROUND,
  HUBBLE,
  PLOUGH,
  skyAt,
  stageAt,
  stages,
  strengthOf,
  viewAt,
} from "./deepField";

const places = Array.from({ length: 201 }, (_, i) => i / 200);

it("only ever zooms in, and waits while Hubble looks", () => {
  const spans = places.map((place) => viewAt(place).span);
  for (let i = 1; i < spans.length; i++) expect(spans[i]).toBeLessThanOrEqual(spans[i - 1]!);
  expect(viewAt(ARRIVED).span).toBeCloseTo(viewAt(EXPOSED).span, 10);
  expect(viewAt(ARRIVED).exposure).toBe(0);
  expect(viewAt(EXPOSED).exposure).toBe(1);
});

it("has all of Hubble's picture in view when it starts looking, and only part of it at the end", () => {
  expect(viewAt(ARRIVED).span).toBeGreaterThan(HUBBLE * 1.2);
  const { span, x, y } = viewAt(1);
  expect(Math.abs(x) + span / 2).toBeLessThan(HUBBLE / 2);
  expect(Math.abs(y) + span / 2).toBeLessThan(HUBBLE / 2);
});

it("always has a picture that covers the view once the stars have gone", () => {
  for (const view of places.map(viewAt)) {
    if (strengthOf(GROUND[0]!, view) < 1) continue;
    const solid = GROUND.filter((picture) => strengthOf(picture, view) === 1);
    // Turned by up to 24 degrees, so its corners have to reach further.
    expect(Math.max(...solid)).toBeGreaterThan(view.span * 1.32);
  }
});

it("puts the sky the way it looks from the ground", () => {
  expect(
    skyAt(CENTRE.ra, CENTRE.dec)!
      .map(Math.abs)
      .every((value) => value < 1e-9),
  ).toBe(true);
  // North is up, and looking up at the sky, east is on the left.
  expect(skyAt(CENTRE.ra, CENTRE.dec + 1)![1]).toBeLessThan(0);
  expect(skyAt(CENTRE.ra + 1, CENTRE.dec)![0]).toBeLessThan(0);
  // The Plough is below the patch, with its handle on the left.
  expect(PLOUGH[0]![0]).toBeLessThan(PLOUGH[6]![0]);
  expect(Math.min(...PLOUGH.slice(0, 5).map(([, y]) => y))).toBeGreaterThan(0);
  expect(skyAt(CENTRE.ra + 180, -CENTRE.dec)).toBeUndefined();
});

it("says what's happening all the way along", () => {
  expect(new Set(places.map(stageAt)).size).toBe(stages.length);
});

it("finds the nearest town, even across the date line", () => {
  const towns = readTowns([
    ["Suva", "", "Fiji", -18.13, 178.44],
    ["Perth", "", "Australia", -31.95, 115.84],
  ]);
  const found = nearestTown(towns, { latitude: -18, longitude: -178 })!;
  expect(found.town.name).toBe("Suva");
  expect(found.distance).toBeGreaterThan(350);
  expect(found.distance).toBeLessThan(400);
  expect(nearestTown([], { latitude: 0, longitude: 0 })).toBeUndefined();
});
