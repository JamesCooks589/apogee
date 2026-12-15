import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { EARTH_RADIUS_KM } from "../satellites/keyframe";
import { coast, orbitAt, orbiterAt, periodAt } from "./orbiters";

// From JPL's Horizons: LRO two hours apart, in km and tenths of a metre a second.
const lro = {
  id: -85,
  name: "LRO",
  start: "2026-12-15T00:00:00.000Z",
  states: [
    [-1591, -593, 626, -6862, 2315, -14873],
    [-1695, -542, 339, -4321, 3203, -15623],
    [-1751, -474, 43, -1663, 3999, -15919],
  ],
};
const at = (time: string) => Date.parse(`2026-12-15T${time}:00Z`);

describe("spacecraft orbiting the Moon", () => {
  it("are where JPL says between the positions we keep, to within a few kilometres", () => {
    const point = new Vector3();
    for (const [time, x, y, z] of [
      ["00:20", -1414, -50, -1165],
      ["01:00", 1658, 591, -554],
      ["01:30", 591, -312, 1683],
      ["02:30", -398, 385, -1761],
      ["03:40", -645, -608, 1571],
    ] as const) {
      expect(orbiterAt(lro, 2, at(time), point)).toBe(true);
      point.multiplyScalar(EARTH_RADIUS_KM);
      expect(point.distanceTo(new Vector3(x, z, -y))).toBeLessThan(8);
    }
  });

  it("aren't anywhere outside the time we have", () => {
    expect(orbiterAt(lro, 2, at("04:01"), new Vector3())).toBe(false);
    expect(orbiterAt(lro, 2, at("00:00") - 1, new Vector3())).toBe(false);
    expect(periodAt(lro, 2, at("05:00"))).toBeUndefined();
    expect(orbitAt(lro, 2, at("05:00"))).toHaveLength(0);
  });

  it("go round in about two hours, in a loop that joins up", () => {
    expect(periodAt(lro, 2, at("02:00"))! / 3600).toBeCloseTo(1.95, 1);
    const points = orbitAt(lro, 2, at("02:00"));
    const [first, last] = [0, points.length - 3].map((i) => new Vector3().fromArray(points, i));
    expect(first!.distanceTo(last!) * EARTH_RADIUS_KM).toBeLessThan(40);
  });

  it("come back to the same place after one orbit, even a long thin one", () => {
    const position = new Vector3(2500, 0, 0);
    const velocity = new Vector3(0, 1.8, 0.3);
    const half = 1 / (2 / 2500 - velocity.lengthSq() / 4902.8);
    const period = 2 * Math.PI * Math.sqrt(half ** 3 / 4902.8);
    expect(coast({ position, velocity }, period).distanceTo(position)).toBeLessThan(0.01);
    expect(coast({ position, velocity }, period / 2).length()).toBeCloseTo(2 * half - 2500, 3);
  });
});
