import { expect, it } from "vitest";
import { blendAt, stops, yearAt, years } from "./vegasYears";

it("starts on 1972 and ends on 2024", () => {
  expect(years[yearAt(0)]!.year).toBe(1972);
  expect(years[yearAt(1)]!.year).toBe(2024);
  expect(blendAt(0)).toEqual({ from: 0, to: 1, mix: 0 });
  expect(blendAt(1)).toEqual({ from: 7, to: 8, mix: 1 });
});

it("holds each year, then fades to the next", () => {
  const step = 1 / (years.length - 1);
  expect(blendAt(step * 0.2).mix).toBe(0);
  expect(blendAt(step * 0.5).mix).toBeCloseTo(0.5);
  expect(blendAt(step * 0.8).mix).toBe(1);
  // Exactly on a year, that year shows by itself.
  expect(blendAt(step * 3)).toEqual({ from: 3, to: 4, mix: 0 });
});

it("names the year that shows more", () => {
  const step = 1 / (years.length - 1);
  expect(yearAt(step * 0.4)).toBe(0);
  expect(yearAt(step * 0.6)).toBe(1);
});

it("stops on every year", () => {
  expect(stops).toHaveLength(years.length - 1);
  expect(stops.at(-1)).toBe(1);
});
