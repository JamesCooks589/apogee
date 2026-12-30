import { Box3, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { compareWith } from "./compare";

/** A model this many metres long, centred on the origin. */
const sized = (length: number) =>
  new Box3(new Vector3(-length / 2, -2, -2), new Vector3(length / 2, 2, 2));

describe("comparing sizes", () => {
  it("puts a person and a bus beside something Hubble's size", () => {
    expect(compareWith(sized(13)).caption).toMatch(/person.*bus/);
  });

  it("puts something Webb's size over a tennis court", () => {
    expect(compareWith(sized(21)).caption).toMatch(/tennis court/);
  });

  it("puts the space station over a rugby field", () => {
    expect(compareWith(sized(109)).caption).toMatch(/rugby field/);
  });

  it("keeps everything beside the model clear of it", () => {
    const box = sized(13);
    const beside = new Box3().setFromObject(compareWith(box).group);
    expect(beside.min.x).toBeGreaterThan(box.max.x);
  });
});
