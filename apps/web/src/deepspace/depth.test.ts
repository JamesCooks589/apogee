import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { depthAt, fadesAt, frame } from "./depth";

describe("zooming out to L2", () => {
  it("leaves the satellites alone until the zoom begins, and ends with only L2", () => {
    expect(depthAt(40, 60, 400)).toBe(0);
    expect(fadesAt(0)).toEqual({ satellites: 1, glow: 0, moon: 0, l2: 0, slide: 0 });
    expect(depthAt(500, 60, 400)).toBe(1);
    expect(fadesAt(1)).toEqual({ satellites: 0, glow: 1, moon: 1, l2: 1, slide: 1 });
  });

  it("moves by the same amount each time the distance doubles", () => {
    const steps = [100, 200, 400].map((distance) => depthAt(distance, 50, 800));
    expect(steps[1]! - steps[0]!).toBeCloseTo(steps[2]! - steps[1]!);
  });

  it("never leaves a gap with neither satellites nor their glow", () => {
    for (let depth = 0; depth <= 1; depth += 0.01) {
      const { satellites, glow } = fadesAt(depth);
      expect(satellites + glow).toBeGreaterThan(0.7);
    }
  });
});

describe("framing", () => {
  it("fits every point, with at least one right at the edge", () => {
    const points = [new Vector3(), new Vector3(240, 0, 0), new Vector3(250, 60, -90)];
    const towards = new Vector3(0, 0, 1);
    const { distance, centre } = frame(points, towards, new Vector3(0, 1, 0), 235, 0.7, 0.4);
    const edges = points.map(
      ({ x, y, z }) => Math.max(Math.abs(x - centre) / 0.7, Math.abs(y) / 0.4) / (distance - z),
    );
    expect(Math.max(...edges)).toBeCloseTo(1);
  });
});
