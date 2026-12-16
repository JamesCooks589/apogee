import { Euler, Matrix4, Vector3 } from "three";
import { expect, it } from "vitest";
import {
  FARTHEST_CLOSE,
  hubbleAxes,
  orbitAxes,
  sunlightAt,
  sunnyCorner,
  turnAboutX,
  turnOfWing,
} from "./lowOrbit";

const suns = [
  [0.3, 0.8, -0.5],
  [-0.7, -0.2, 0.6],
  [0.9, 0.1, 0.1],
  [-0.1, -0.9, -0.3],
].map(([x, y, z]) => new Vector3(x, y, z).normalize());

const column = (axes: Matrix4, index: number) => new Vector3().setFromMatrixColumn(axes, index);

it("keeps away from Earth up and its orbit ahead", () => {
  const position = new Vector3(0.4, 0.9, 0.3);
  // Orbits aren't perfect circles, so it's also climbing a little.
  const axes = orbitAxes(position, new Vector3(1, -0.2, 0.1), new Matrix4());
  expect(column(axes, 1).angleTo(position)).toBeCloseTo(0);
  expect(column(axes, 2).dot(column(axes, 1))).toBeCloseTo(0);
  expect(column(axes, 2).x).toBeGreaterThan(0.8);
  expect(axes.determinant()).toBeCloseTo(1);
});

it("points Hubble at its target with its open door towards the Sun", () => {
  const looking = new Vector3(0, 0, 1);
  const axes = hubbleAxes(new Vector3(0.6, 0, -0.8), looking, new Matrix4());
  expect(column(axes, 2).angleTo(looking)).toBeCloseTo(0);
  expect(column(axes, 1).x).toBeCloseTo(1);
  expect(axes.determinant()).toBeCloseTo(1);
});

it.each(suns)("turns Hubble's panels as square to the Sun as they go", (towards) => {
  const faceAt = (angle: number) =>
    new Vector3(0, 1, 0).applyEuler(new Euler(angle, 0, 0)).dot(towards);
  const best = faceAt(turnAboutX(towards));
  for (let angle = 0; angle < 6.3; angle += 0.1) expect(best).toBeGreaterThanOrEqual(faceAt(angle));
});

it.each(suns)("turns the station's wings to face the Sun exactly", (towards) => {
  for (const side of [1, -1]) {
    const face = new Vector3(side, 0, 0)
      .applyEuler(new Euler(0, 0, turnOfWing(towards, side)))
      .applyEuler(new Euler(turnAboutX(towards), 0, 0));
    expect(face.angleTo(towards)).toBeCloseTo(0);
  }
});

it("goes dark behind the Earth", () => {
  const sun = new Vector3(1, 0, 0);
  expect(sunlightAt(new Vector3(1.07, 0, 0), sun)).toBe(1);
  expect(sunlightAt(new Vector3(0, 1.07, 0), sun)).toBe(1);
  expect(sunlightAt(new Vector3(-1.07, 0, 0), sun)).toBe(0);
  expect(sunlightAt(new Vector3(-0.6, 0.9, 0), sun)).toBe(0);
  expect(sunlightAt(new Vector3(-0.2, 1.06, 0), sun)).toBe(1);
});

it("looks from the sunny side, with the Earth below", () => {
  for (const sun of suns) {
    const corner = sunnyCorner(sun);
    expect(corner.x * sun.x + corner.z * sun.z).toBeGreaterThan(0);
    expect(corner.y).toBeGreaterThan(0.15);
  }
});

it("can't end up inside the Earth, even looking straight up from below", () => {
  const lowest = 1 + 250 / 6378;
  expect(lowest - FARTHEST_CLOSE).toBeGreaterThan(1.004);
});
