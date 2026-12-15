import { describe, expect, it } from "vitest";
import file from "../../public/data/deep-space.json";
import orbiters from "../../public/data/moon.json";
import { crafts, searchCrafts } from "./crafts";

const names = (text: string) => searchCrafts(text).map(({ name }) => name);

describe("spacecraft", () => {
  it("all have positions, and everything with positions is described", () => {
    const tracked = [...file.bodies, ...orbiters.bodies].map(({ id }) => id);
    expect(tracked.toSorted()).toEqual(crafts.map(({ id }) => id).toSorted());
  });

  it("are found by name, full name, nickname or place", () => {
    expect(names("webb")).toEqual(["Webb"]);
    expect(names("JWST")).toEqual(["Webb"]);
    expect(names("nancy")).toEqual(["Roman"]);
    expect(names("aditya-l1")).toEqual(["Aditya-L1"]);
    expect(names("L2")).toEqual(["Webb", "Roman", "Euclid"]);
    expect(names("moon")).toEqual([
      "Moon",
      "LRO",
      "Danuri",
      "Chandrayaan-2",
      "ARTEMIS-P1",
      "ARTEMIS-P2",
    ]);
    expect(names("KPLO")).toEqual(["Danuri"]);
    expect(names("starlink")).toEqual([]);
    expect(names(" ")).toEqual([]);
  });
});
