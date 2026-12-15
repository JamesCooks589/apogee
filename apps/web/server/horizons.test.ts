import { describe, expect, it } from "vitest";
import { readLimit, readStates } from "./horizons";

const start = Date.parse("2026-12-14T00:00:00Z");
const stop = Date.parse("2026-12-15T00:00:00Z");
const answer = (rows: string[]) => `Target body name\n$$SOE\n${rows.join("\n")}\n$$EOE\nTIME`;
const first =
  "2461388.500000000, A.D. 2026-Dec-14 00:00:00.0000,  2.638329500918437E+05,  1.647528016960989E+06,  3.237176373542733E+05, -1.671173503780127E+03,  7.221677112460811E+02,  7.067697267413263E+02,";
const second = first.replace("2461388.5", "2461389.5");

describe("reading JPL's positions", () => {
  it("keeps position and velocity, to the kilometre", () => {
    const track = readStates(answer([first, second]), start, stop);
    expect(track.start).toBe("2026-12-14T00:00:00.000Z");
    expect(track.states[0]).toEqual([263833, 1647528, 323718, -1671, 722, 707]);
  });

  it("rejects answers with no table, missing days or unreadable numbers", () => {
    const read = (text: string) => () => readStates(text, start, stop);
    expect(read("Cannot interpret date.")).toThrow("No positions in");
    expect(read(answer([first]))).toThrow("1 positions instead of 2");
    expect(read(answer([first, first]))).toThrow("skipped one");
    expect(read(answer([first, second.replace("1.647528016960989E+06", "n.a.")]))).toThrow(
      "Can't read",
    );
  });

  it("finds which days JPL does have, when it's asked for too many", () => {
    const after =
      'No ephemeris for target "ACE (spacecraft)" after A.D. 2027-JAN-07 00:01:09.1841 TDB';
    expect(readLimit(after)).toEqual({ side: "after", day: Date.parse("2027-01-06T00:00:00Z") });
    const before =
      'No ephemeris for target "Roman Space Telescope (spacecraft)" prior to A.D. 2026-AUG-30 12:00:00.0000 TDB';
    expect(readLimit(before)).toEqual({
      side: "prior to",
      day: Date.parse("2026-08-31T00:00:00Z"),
    });
    expect(readLimit(answer([first]))).toBeUndefined();
  });
});
