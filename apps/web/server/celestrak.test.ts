import { describe, expect, it } from "vitest";
import { packSnapshot } from "./celestrak";

const header =
  "OBJECT_NAME,OBJECT_ID,EPOCH,MEAN_MOTION,ECCENTRICITY,INCLINATION,RA_OF_ASC_NODE,ARG_OF_PERICENTER,MEAN_ANOMALY,EPHEMERIS_TYPE,CLASSIFICATION_TYPE,NORAD_CAT_ID,ELEMENT_SET_NO,REV_AT_EPOCH,BSTAR,MEAN_MOTION_DOT,MEAN_MOTION_DDOT";
const orbit =
  "1998-067A,2026-12-14T05:25:08.403744,15.49870566,.0007114,51.6312,129.0423,127.3664,232.7974,0,U,25544,999,59966,.10829254E-3,.5703E-4,0";
const now = new Date("2026-12-14T12:00:00Z");

describe("packing CelesTrak's CSV", () => {
  it("keeps the fields the app needs, as numbers", () => {
    const snapshot = JSON.parse(packSnapshot(`${header}\r\nISS (ZARYA),${orbit}\r\n`, now, 1));
    expect(snapshot.fetchedAt).toBe("2026-12-14T12:00:00.000Z");
    expect(snapshot.satellites).toEqual([
      [
        25544,
        "ISS (ZARYA)",
        "1998-067A",
        "2026-12-14T05:25:08.403744",
        15.49870566,
        0.0007114,
        51.6312,
        129.0423,
        127.3664,
        232.7974,
        0.00010829254,
        0.00005703,
        0,
      ],
    ]);
  });

  it("copes with commas and quotes in names", () => {
    const snapshot = JSON.parse(packSnapshot(`${header}\n"ONE, ""TWO""",${orbit}`, now, 1));
    expect(snapshot.satellites[0].slice(0, 3)).toEqual([25544, 'ONE, "TWO"', "1998-067A"]);
  });

  it("rejects data that would break the globe", () => {
    expect(() => packSnapshot("<html>Busy</html>", now, 1)).toThrow("no NORAD_CAT_ID");
    expect(() => packSnapshot(`${header}\nISS,${orbit.replace("51.6312", "")}`, now, 1)).toThrow(
      "Can't read this satellite",
    );
    expect(() => packSnapshot(`${header}\nISS,${orbit}`, now)).toThrow("Only 1 satellites");
  });
});
