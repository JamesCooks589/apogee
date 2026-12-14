import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { earthRotation, sunDirection } from "./sky";

/** The place on Earth with the Sun directly overhead, in degrees. */
function subsolarPoint(time: string) {
  const at = Date.parse(time);
  const sun = sunDirection(at).applyAxisAngle(new Vector3(0, 1, 0), -earthRotation(at));
  return {
    latitude: (Math.asin(sun.y) * 180) / Math.PI,
    longitude: (Math.atan2(-sun.z, sun.x) * 180) / Math.PI,
  };
}

describe("the Sun over the turning Earth", () => {
  it("is over the Tropic of Cancer near Greenwich at noon on the June solstice", () => {
    const { latitude, longitude } = subsolarPoint("2026-06-21T12:00:00Z");
    expect(latitude).toBeCloseTo(23.44, 1);
    expect(Math.abs(longitude)).toBeLessThan(1);
  });

  it("has moved a quarter of the way round to the west six hours later", () => {
    const { longitude } = subsolarPoint("2026-06-21T18:00:00Z");
    expect(longitude).toBeGreaterThan(-91);
    expect(longitude).toBeLessThan(-89);
  });

  it("is over the equator at the March equinox", () => {
    expect(Math.abs(subsolarPoint("2026-03-20T14:46:00Z").latitude)).toBeLessThan(0.05);
  });
});
