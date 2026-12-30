import { Matrix4, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { models } from "../satellites/models";
import { closeModels } from "./closeModels";

describe("close models", () => {
  it("knows how to show every satellite with a model", () => {
    for (const noradId of Object.keys(models))
      expect(closeModels[Number(noradId)], noradId).toBeDefined();
  });

  it("turns the Sun watcher's top to the Sun, even heading straight for it", () => {
    const sdo = closeModels[36395]!;
    for (const sun of [new Vector3(0.6, 0.8, 0), new Vector3(0, 0, 1)]) {
      const axes = sdo.axes(new Matrix4(), sun, undefined, new Matrix4());
      expect(new Vector3().setFromMatrixColumn(axes, 1).distanceTo(sun)).toBeLessThan(1e-9);
      expect(axes.determinant()).toBeCloseTo(1);
    }
  });
});
