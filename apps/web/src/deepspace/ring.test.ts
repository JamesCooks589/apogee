import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import file from "../../public/data/deep-space.json";
import { EARTH_RADIUS_KM } from "../satellites/keyframe";
import { bodyAt, MOON, ringOf } from "./positions";

const DAY = 24 * 60 * 60 * 1000;
const moon = file.bodies.find(({ id }) => id === MOON)!;
const last = Date.parse(moon.start) + (moon.states.length - 1) * DAY;

describe("the Moon's orbit", () => {
  it.each([
    ["most days", last - 40 * DAY],
    ["near the end of what's known", last - 5 * DAY],
    ["at the very end", last],
  ])("is a closed ring that goes through the Moon, %s", (_, time) => {
    const points = ringOf(moon, time, 27.32 * DAY);
    const at = (i: number) => new Vector3().fromArray(points, i);
    expect(at(0).distanceTo(at(points.length - 3))).toBeLessThan(0.001);

    const now = new Vector3();
    expect(bodyAt(moon, time, now)).toBe(true);
    let nearest = Infinity;
    for (let i = 3; i < points.length; i += 3) {
      const [from, along] = [at(i - 3), at(i).sub(at(i - 3))];
      const share = now.clone().sub(from).dot(along) / along.lengthSq();
      const spot = from.addScaledVector(along, Math.min(1, Math.max(0, share)));
      nearest = Math.min(nearest, spot.distanceTo(now));
    }
    expect(nearest * EARTH_RADIUS_KM).toBeLessThan(100);
  });
});
