import { Vector3 } from "three";
import { expect, it } from "vitest";
import { isBlocked } from "./createSight";

it("says when the Earth is in the way", () => {
  const hubble = new Vector3(1.08, 0, 0);
  expect(isBlocked(hubble, new Vector3(1, 0, 0))).toBe(false);
  expect(isBlocked(hubble, new Vector3(-1, 0, 0))).toBe(true);
  // From this height the ground falls away, so it can see a little below level.
  const below = (degrees: number) => {
    const angle = (degrees * Math.PI) / 180;
    return new Vector3(-Math.sin(angle), Math.cos(angle), 0);
  };
  expect(isBlocked(hubble, below(21))).toBe(false);
  expect(isBlocked(hubble, below(23))).toBe(true);
});
