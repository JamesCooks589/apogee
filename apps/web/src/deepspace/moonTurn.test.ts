import { Matrix4, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import file from "../../public/data/deep-space.json";
import { moonAxes } from "./moonTurn";
import { bodyAt, MOON } from "./positions";

describe("the way the Moon is turned", () => {
  // JPL's figures for the point on the Moon right below Earth, in degrees east and north.
  it.each([
    ["2026-12-01", 6.669, 1.346],
    ["2026-12-08", 3.401, 6.474],
    ["2026-12-15", -5.685, -0.566],
    ["2026-12-22", -4.627, -6.555],
  ])("faces Earth the right way on %s", (day, east, north) => {
    const time = Date.parse(`${day}T00:00:00Z`);
    const earth = new Vector3();
    expect(
      bodyAt(
        file.bodies.find(({ id }) => id === MOON)!,
        time,
        earth,
      ),
    ).toBe(true);
    earth.negate().normalize().applyMatrix4(moonAxes(time, new Matrix4()).transpose());
    const degrees = 180 / Math.PI;
    expect(Math.abs(Math.atan2(-earth.z, earth.x) * degrees - east)).toBeLessThan(0.1);
    expect(Math.abs(Math.asin(earth.y) * degrees - north)).toBeLessThan(0.1);
  });
});
