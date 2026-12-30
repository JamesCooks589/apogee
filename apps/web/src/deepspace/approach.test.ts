import { Matrix4, Vector3 } from "three";
import { expect, it } from "vitest";
import { sunDirection } from "../scene/sky";
import {
  apartAt,
  boostAt,
  facingAxes,
  homingAt,
  METRE,
  rollAt,
  turnBetween,
  webbAxes,
} from "./approach";
import { sunAxes } from "./positions";

const WHOLE = 400;
const CLOSE = 35 * METRE;

it("starts with the whole region in view and ends at the spacecraft", () => {
  expect(homingAt(WHOLE, WHOLE)).toBe(0);
  expect(homingAt(WHOLE / 10, WHOLE)).toBe(1);
  for (const at of [apartAt, rollAt]) {
    expect(at(WHOLE)).toBe(0);
    expect(at(CLOSE)).toBe(1);
  }
});

it("only rolls the view once everything around has faded", () => {
  expect(apartAt(3)).toBeGreaterThan(0.9);
  expect(rollAt(3)).toBe(0);
});

it("only zooms faster across the empty part", () => {
  expect(boostAt(WHOLE)).toBe(0);
  expect(boostAt(0.01)).toBeCloseTo(9);
  expect(boostAt(CLOSE)).toBe(0);
});

it("turns from one direction to another, even the opposite one", () => {
  const x = new Vector3(1, 0, 0);
  expect(turnBetween(x, new Vector3(0, 1, 0), 0.5).angleTo(x)).toBeCloseTo(Math.PI / 4);
  const back = turnBetween(x, new Vector3(-1, 0, 0), 1);
  expect(back.x).toBeCloseTo(-1);
  expect(turnBetween(x, new Vector3(-1, 0, 0), 0.5).length()).toBeCloseTo(1);
});

it("points Webb where it's looking, with the sunshield towards the Sun", () => {
  const sun = new Vector3(1, 0, 0);
  // 100 degrees from the Sun, which the sunshield allows.
  const angle = (100 * Math.PI) / 180;
  const looking = new Vector3(Math.cos(angle), 0, Math.sin(angle));
  const axes = webbAxes(sun, looking, new Matrix4());
  const [right, up, ahead] = [new Vector3(), new Vector3(), new Vector3()];
  axes.extractBasis(right, up, ahead);
  expect(ahead.distanceTo(looking)).toBeCloseTo(0);
  expect((up.negate().angleTo(sun) * 180) / Math.PI).toBeCloseTo(10);
  expect(axes.determinant()).toBeCloseTo(1);
});

it("turns the other models to the Sun, or up from Earth's orbit for Wind", () => {
  const time = Date.parse("2026-12-30T12:00:00Z");
  const around = sunAxes(time, new Matrix4());
  const up = new Vector3().setFromMatrixColumn(around, 1);
  const sun = sunDirection(time);
  const column = (axes: Matrix4, index: number) => new Vector3().setFromMatrixColumn(axes, index);

  const facingSun = facingAxes("sun", around, new Matrix4());
  expect(column(facingSun, 1).distanceTo(sun)).toBeLessThan(1e-9);
  expect(column(facingSun, 2).distanceTo(up)).toBeLessThan(1e-9);
  expect(facingSun.determinant()).toBeCloseTo(1);

  const spinning = facingAxes("north", around, new Matrix4());
  expect(column(spinning, 1).distanceTo(up)).toBeLessThan(1e-9);
  expect(column(spinning, 2).distanceTo(sun)).toBeLessThan(1e-9);
  expect(spinning.determinant()).toBeCloseTo(1);
});
