import { expect, it } from "vitest";
import { layoutAt, stageAt, stages, stops } from "./tiangongStages";

it("starts with Tianhe alone", () => {
  expect(layoutAt(0)).toEqual({
    wentian: undefined,
    mengtian: undefined,
    shenzhou: undefined,
    tianzhou: undefined,
    moving: undefined,
  });
  expect(stageAt(0)).toBe(0);
});

it("docks Wentian at the front, then swings it to the side", () => {
  expect(layoutAt(0.2).wentian).toEqual({ angle: 180, away: 0 });
  expect(layoutAt(0.4).wentian).toEqual({ angle: 90, away: 0 });
  expect(layoutAt(0.4).mengtian).toBeUndefined();
});

it("ends as a T, with visitors at the front and back", () => {
  const end = layoutAt(1);
  expect(end.wentian).toEqual({ angle: 90, away: 0 });
  expect(end.mengtian).toEqual({ angle: 270, away: 0 });
  expect(end.shenzhou).toBe(0);
  expect(end.tianzhou).toBe(0);
  expect(end.moving).toBeUndefined();
});

it("names each move after the stage it leads to", () => {
  expect(stageAt(0.1)).toBe(1);
  expect(stageAt(0.2)).toBe(1);
  expect(stageAt(0.21)).toBe(2);
  expect(stageAt(1)).toBe(stages.length - 1);
  expect(layoutAt(0.3).moving).toBe("wentian");
  expect(layoutAt(0.7).moving).toBe("mengtian");
});

it("stops at the end of every move", () => {
  expect(stops).toEqual([0.2, 0.4, 0.6, 0.8, 1]);
});
