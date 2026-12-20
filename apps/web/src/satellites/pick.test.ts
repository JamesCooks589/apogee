import { Matrix4, PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { behindEarth, companionsOf, pickSatellite, positionAt } from "./pick";

const camera = new PerspectiveCamera(45, 2, 0.01, 1000);
camera.position.set(0, 0, 5);
camera.updateMatrixWorld();
const viewProjection = new Matrix4().multiplyMatrices(
  camera.projectionMatrix,
  camera.matrixWorldInverse,
);

/** Satellites that stay where they are. */
const still = (...positions: number[][]) => {
  const data = positions.flatMap((position) => [...position, 0, 0, 0]);
  return { from: data, to: data, progress: 0.5 };
};
const middle = { x: 400, y: 200, reach: 12, width: 800, height: 400 };
const pick = (moment: ReturnType<typeof still>, area = middle) =>
  pickSatellite(moment, viewProjection, camera.position, area, new Vector3());

describe("picking a satellite", () => {
  it("takes the one closest to the pointer", () => {
    expect(pick(still([0.06, 0, 1.2], [0.02, 0, 1.2], [0, 0.05, 1.2]))).toBe(1);
  });

  it("takes the first of several in the same place", () => {
    expect(pick(still([0.001, 0, 1.2], [0, 0, 1.2]))).toBe(0);
  });

  it("skips satellites that are filtered out", () => {
    const moment = still([0, 0, 1.2], [0.05, 0, 1.2]);
    const point = new Vector3();
    const { position } = camera;
    expect(pickSatellite(moment, viewProjection, position, middle, point, [0, 1])).toBe(1);
  });

  it("finds one away from the middle, the right way up", () => {
    const { x, y } = new Vector3(1, 0.8, 1.2).project(camera);
    const area = { ...middle, x: (x + 1) * 400, y: (1 - y) * 200 };
    expect(area.y).toBeLessThan(200);
    expect(pick(still([1, -0.8, 1.2], [1, 0.8, 1.2]), area)).toBe(1);
  });

  it("ignores satellites out of reach, behind Earth, behind the camera or without a position", () => {
    expect(pick(still([0.5, 0, 1.2], [0, 0, -1.2], [0, 0, 6], [0, 0, 0]))).toBeUndefined();
  });
});

describe("companionsOf", () => {
  it("finds what's within a kilometre, but not the satellite itself", () => {
    const km = 1 / 6378;
    const moment = still([1.1, 0, 0], [1.1, 0.5 * km, 0], [1.1, 2 * km, 0], [0, 0, 0], [1.1, 0, 0]);
    expect(companionsOf(moment, 0)).toEqual([1, 4]);
    expect(companionsOf(moment, 2)).toEqual([]);
    expect(companionsOf(moment, 3)).toEqual([]);
  });

  it("leaves out what's only passing by", () => {
    const data = [1.1, 0, 0, 0, 0.07, 0, 1.1, 0, 0, 0, 0, 0.07, 1.1, 0, 0, 0, 0.07, 0.00001];
    expect(companionsOf({ from: data, to: data, progress: 0 }, 0)).toEqual([2]);
  });
});

describe("positionAt", () => {
  it("starts and ends on the keyframes", () => {
    const from = [1, 2, 3, 0.1, 0.2, 0.3];
    const to = [2, 3, 4, 0.3, 0.2, 0.1];
    const out = new Vector3();
    positionAt({ from, to, progress: 0 }, 0, out);
    expect(out.toArray()).toEqual([1, 2, 3]);
    positionAt({ from, to, progress: 1 }, 0, out);
    expect(out.toArray()).toEqual([2, 3, 4]);
  });

  it("has nothing for a satellite that isn't there", () => {
    expect(positionAt(still([1, 0, 0]), 5, new Vector3())).toBe(false);
  });
});

describe("behindEarth", () => {
  it("only hides what Earth covers", () => {
    expect(behindEarth(camera.position, new Vector3(0, 0, -2))).toBe(true);
    expect(behindEarth(camera.position, new Vector3(0, 0, 2))).toBe(false);
    expect(behindEarth(camera.position, new Vector3(0, 2, -2))).toBe(false);
  });
});
