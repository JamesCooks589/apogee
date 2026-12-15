import { describe, expect, it } from "vitest";
import { packDeepSpace } from "./horizons";

const start = new Date("2026-12-14T00:00:00Z");
const now = new Date("2026-12-15T08:00:00Z");
const answer = (rows: string[]) => `Target body name\n$$SOE\n${rows.join("\n")}\n$$EOE\nTIME`;
const first =
  "2461388.500000000, A.D. 2026-Dec-14 00:00:00.0000,  2.638329500918437E+05,  1.647528016960989E+06,  3.237176373542733E+05, -1.671173503780127E+03,  7.221677112460811E+02,  7.067697267413263E+02,";
const second = first.replace("2461388.5", "2461389.5");
const four = (text: string) => [text, text, text, text];

describe("packing JPL's positions", () => {
  it("keeps each body's position and velocity, to the kilometre", () => {
    const file = JSON.parse(packDeepSpace(four(answer([first, second])), start, now, 1));
    expect(file.start).toBe("2026-12-14T00:00:00.000Z");
    expect(file.bodies.map(({ name }: { name: string }) => name)).toEqual([
      "Moon",
      "Webb",
      "Roman",
      "Euclid",
    ]);
    expect(file.bodies[1].states[0]).toEqual([263833, 1647528, 323718, -1671, 722, 707]);
  });

  it("rejects answers with no table, missing days or unreadable numbers", () => {
    const pack = (text: string) => () => packDeepSpace(four(text), start, now, 1);
    expect(pack('No ephemeris for target "Webb" after A.D. 2031')).toThrow("0 positions for Moon");
    expect(pack(answer([first]))).toThrow("1 positions for Moon");
    expect(pack(answer([first, first]))).toThrow("skipped a day");
    expect(pack(answer([first, second.replace("1.647528016960989E+06", "n.a.")]))).toThrow(
      "Can't read",
    );
  });
});
