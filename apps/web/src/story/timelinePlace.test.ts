import { expect, it } from "vitest";
import { placeAt, scrollFor } from "./timelinePlace";

const stops = [100, 300, 1000];

it("follows the page from stop to stop", () => {
  expect(placeAt(0, stops, 5000)).toBe(-1);
  expect(placeAt(100, stops, 5000)).toBe(0);
  expect(placeAt(200, stops, 5000)).toBe(0.5);
  expect(placeAt(300, stops, 5000)).toBe(1);
  expect(placeAt(4000, stops, 5000)).toBe(2);
});

it("reaches the last stop even when the page ends before it", () => {
  expect(placeAt(899, stops, 900)).toBe(2);
  expect(placeAt(600, stops, 900)).toBe(1.5);
});

it("turns a place back into a scroll position", () => {
  expect(scrollFor(0.5, stops, 5000)).toBe(200);
  expect(scrollFor(2, stops, 5000)).toBe(1000);
  expect(scrollFor(-3, stops, 5000)).toBe(100);
  expect(scrollFor(9, stops, 900)).toBe(900);
});
