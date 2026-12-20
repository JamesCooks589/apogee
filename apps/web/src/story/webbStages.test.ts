import { expect, it } from "vitest";
import { stepAt, steps, stops, unfoldedAt } from "./webbStages";

it("starts folded up and ends fully open", () => {
  expect(new Set(Object.values(unfoldedAt(0)))).toEqual(new Set([0]));
  expect(new Set(Object.values(unfoldedAt(1)))).toEqual(new Set([1]));
});

it("moves every part exactly once, and never back", () => {
  const moved = steps.flatMap(({ moves }) => Object.keys(moves));
  expect(moved.toSorted()).toEqual(Object.keys(unfoldedAt(0)).toSorted());
  let before = unfoldedAt(0);
  for (let place = 0; place <= 1; place += 0.005) {
    const now = unfoldedAt(place);
    for (const part of Object.keys(now) as (keyof typeof now)[]) {
      expect(now[part]).toBeGreaterThanOrEqual(before[part]);
    }
    before = now;
  }
});

it("stops once in each step, when everything in it has finished moving", () => {
  expect(stops.slice(0, -1).map((place) => stepAt(place).index)).toEqual(
    steps.map((_, index) => index),
  );
  for (const place of stops) {
    expect(Object.values(unfoldedAt(place)).every((part) => part === 0 || part === 1)).toBe(true);
  }
});
