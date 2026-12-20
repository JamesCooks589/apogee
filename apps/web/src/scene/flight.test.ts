import { PerspectiveCamera, Spherical, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { behindEarth } from "../satellites/pick";
import { between, orbitAround, viewpointFor } from "./flight";

/** Low, polar, geostationary and very distant satellites: position, then direction of travel. */
const satellites: [string, number[], number[]][] = [
  ["low", [0.6, 0.5, 0.75], [1, 0, -0.8]],
  ["over the pole", [0, 1.1, 0], [0, 0, 1]],
  ["geostationary", [6.6, 0, 0], [0, 0, -1]],
  ["far out", [20, 10, 50], [1, 0, -0.4]],
];

describe("flying to a satellite", () => {
  it.each(
    satellites.flatMap((satellite) =>
      [16 / 9, 430 / 932].map((aspect) => [...satellite, aspect] as const),
    ),
  )("ends with a %s one in view", (_, at, going, aspect) => {
    const position = new Vector3(...at);
    const camera = new PerspectiveCamera(45, aspect, 0.01, 1000);
    const halfView = Math.tan(Math.PI / 8) * Math.min(1, aspect);
    const start = new Vector3(0, 1, 4);
    const viewpoint = viewpointFor(position, new Vector3(...going), start, halfView, 3);
    camera.position.setFromSpherical(viewpoint);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();

    expect(behindEarth(camera.position, position)).toBe(false);
    const { x, y, z } = position.clone().project(camera);
    expect(z).toBeLessThan(1);
    expect(Math.max(Math.abs(x), Math.abs(y))).toBeLessThan(0.75);
  });

  // Chandra, at the lowest and highest points of its orbit. Speeds are per minute.
  it.each([
    ["lowest", 2.2, 0.0676],
    ["highest", 21.8, 0.00682],
  ])("shows all of a stretched orbit from its %s point", (_, height, speed) => {
    const position = new Vector3(height, 0, 0);
    const velocity = new Vector3(0, 0, -speed);
    const orbit = orbitAround(position, velocity);
    expect(Math.max(...orbit.map((point) => point.length()))).toBeGreaterThan(18);
    const camera = new PerspectiveCamera(45, 16 / 9, 0.01, 1000);
    const halfView = Math.tan(Math.PI / 8);
    camera.position.setFromSpherical(
      viewpointFor(position, velocity, new Vector3(0, 1, 4), halfView, 3),
    );
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    for (const point of orbit) {
      const { x, y, z } = point.project(camera);
      expect(z).toBeLessThan(1);
      expect(Math.max(Math.abs(x), Math.abs(y))).toBeLessThan(1);
    }
  });

  it("follows a round orbit all the way round", () => {
    const { position, velocity } = {
      position: new Vector3(0, 1.1, 0),
      velocity: new Vector3(0.0709, 0, 0),
    };
    for (const point of orbitAround(position, velocity)) expect(point.length()).toBeCloseTo(1.1, 1);
  });

  it("takes the short way round", () => {
    const from = new Spherical(4, 1, 3);
    const to = new Spherical(16, 1.4, -3);
    expect(between(from, to, 0)).toEqual(from);
    const middle = between(from, to, 0.5);
    expect(middle.radius).toBeCloseTo(8);
    expect(middle.phi).toBeCloseTo(1.2);
    expect(Math.abs(middle.theta)).toBeGreaterThan(3);
    expect(Math.cos(between(from, to, 1).theta)).toBeCloseTo(Math.cos(-3));
  });
});
