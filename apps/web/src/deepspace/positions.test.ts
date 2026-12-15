import { Matrix4, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { EARTH_RADIUS_KM } from "../satellites/keyframe";
import { sunDirection } from "../scene/sky";
import { bodyAt, loopOf, sunAxes, type Body, type DeepSpaceFile } from "./positions";

const DAY = 24 * 60 * 60 * 1000;
const start = Date.parse("2026-12-14T00:00:00Z");

// JPL's own answers for Webb on 14, 15 and 16 December 2026.
const webb: Body = {
  id: -170,
  name: "Webb",
  states: [
    [263833, 1647528, 323718, -1671, 722, 707],
    [262063, 1648254, 324604, -1878, 726, 1064],
    [260058, 1648969, 325839, -2139, 699, 1402],
  ],
};
const file: DeepSpaceFile = { fetchedAt: "", start: new Date(start).toISOString(), bodies: [webb] };
const inScene = ([x, y, z]: number[]) => new Vector3(x!, z!, -y!).divideScalar(EARTH_RADIUS_KM);

describe("where things are", () => {
  it("passes through the daily positions and curves between them", () => {
    const point = new Vector3();
    expect(bodyAt(file, webb, start + DAY, point)).toBe(true);
    expect(point.distanceTo(inScene(webb.states[1]!))).toBeLessThan(1e-9);

    bodyAt(file, webb, start + DAY / 2, point);
    const straight = inScene(webb.states[0]!).lerp(inScene(webb.states[1]!), 0.5);
    // It speeds up by a few hundred km a day, so it's close to the middle but not on it.
    expect(point.distanceTo(straight) * EARTH_RADIUS_KM).toBeLessThan(100);
  });

  it("includes the last position, and nothing outside the ones we have", () => {
    const point = new Vector3();
    expect(bodyAt(file, webb, start + 2 * DAY, point)).toBe(true);
    expect(bodyAt(file, webb, start + 2 * DAY + 1, point)).toBe(false);
    expect(bodyAt(file, webb, start - 1, point)).toBe(false);
  });
});

describe("axes that turn with the Sun", () => {
  it("point away from the Sun, and put Webb out near L2", () => {
    const away = new Vector3(1, 0, 0).applyMatrix4(sunAxes(start, new Matrix4()));
    expect(away.dot(sunDirection(start))).toBeCloseTo(-1);

    const loop = loopOf(file, webb, start, start + 2 * DAY);
    expect(loop[0]! * EARTH_RADIUS_KM).toBeGreaterThan(1_500_000);
    expect(Math.hypot(loop[1]!, loop[2]!) * EARTH_RADIUS_KM).toBeLessThan(500_000);
  });
});
