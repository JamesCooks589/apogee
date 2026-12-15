import { expect, it } from "vitest";
import { placeNames, type Label } from "./labels";

const label = (x: number, y: number, side?: Label["side"]): Label => ({
  x,
  y,
  width: 60,
  height: 18,
  side,
});

it("puts names on the right, unless that's off the page or in the way", () => {
  expect(placeNames([label(100, 100)], 400, 400)).toEqual(["right"]);
  expect(placeNames([label(380, 100)], 400, 400)).toEqual(["left"]);
  expect(placeNames([label(100, 100), label(140, 100)], 400, 400)).toEqual(["left", "right"]);
});

it("leaves a name where it is while it still fits", () => {
  expect(placeNames([label(200, 200, "above")], 400, 400)).toEqual(["above"]);
  expect(placeNames([label(200, 5, "above")], 400, 400)).toEqual(["below"]);
});

it("gives up on names with no room, and later ones first", () => {
  const crowd = Array.from({ length: 12 }, () => label(200, 200));
  const sides = placeNames(crowd, 400, 400);
  expect(sides[0]).toBe("right");
  expect(sides.at(-1)).toBeUndefined();
});

it("keeps names clear of anything else on the page", () => {
  const panel = { left: 110, top: 0, right: 400, bottom: 400 };
  expect(placeNames([label(100, 100)], 400, 400, [panel])).toEqual(["left"]);
});
