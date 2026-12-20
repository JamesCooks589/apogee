import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { arrivals, deliveries, deliveryAt, MOVED } from "./stationStages";

const parts = deliveries.flatMap((delivery) => delivery.parts);

it("brings every piece of the model, once", () => {
  const file = readFileSync("public/models/station-parts.glb");
  const { nodes, scenes } = JSON.parse(
    file.subarray(20, 20 + file.readUInt32LE(12)).toString("utf8"),
  ) as { nodes: { name: string }[]; scenes: { nodes: number[] }[] };
  const inModel = scenes[0]!.nodes.map((node) => nodes[node]!.name);
  expect(parts.toSorted()).toEqual(inModel.toSorted());
  expect(parts).toContain(MOVED);
});

it("knows which delivery is arriving, and how far along it is", () => {
  expect(deliveryAt(0)).toEqual({ index: 0, progress: 0 });
  expect(deliveryAt(1)).toEqual({ index: deliveries.length - 1, progress: 1 });
  const { index, progress } = deliveryAt(2.5 / deliveries.length);
  expect(index).toBe(2);
  expect(progress).toBeCloseTo(0.5);
});

it("stops once at each delivery", () => {
  expect(arrivals.slice(0, -1).map((place) => deliveryAt(place).index)).toEqual(
    deliveries.map((_, index) => index),
  );
  expect(arrivals.at(-1)).toBe(1);
});
