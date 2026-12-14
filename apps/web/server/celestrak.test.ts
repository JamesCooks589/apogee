import { describe, expect, it } from "vitest";
import { packCatalog, packOrbits } from "./celestrak";

const header =
  "OBJECT_NAME,OBJECT_ID,EPOCH,MEAN_MOTION,ECCENTRICITY,INCLINATION,RA_OF_ASC_NODE,ARG_OF_PERICENTER,MEAN_ANOMALY,EPHEMERIS_TYPE,CLASSIFICATION_TYPE,NORAD_CAT_ID,ELEMENT_SET_NO,REV_AT_EPOCH,BSTAR,MEAN_MOTION_DOT,MEAN_MOTION_DDOT";
const orbit =
  "1998-067A,2026-12-14T05:25:08.403744,15.49870566,.0007114,51.6312,129.0423,127.3664,232.7974,0,U,25544,999,59966,.10829254E-3,.5703E-4,0";
const now = new Date("2026-12-14T12:00:00Z");

describe("packing orbits", () => {
  it("keeps the fields the app needs, as numbers", () => {
    const snapshot = JSON.parse(packOrbits(`${header}\r\nISS (ZARYA),${orbit}\r\n`, now, 1));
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
    const snapshot = JSON.parse(packOrbits(`${header}\n"ONE, ""TWO""",${orbit}`, now, 1));
    expect(snapshot.satellites[0].slice(0, 3)).toEqual([25544, 'ONE, "TWO"', "1998-067A"]);
  });

  it("rejects data that would break the globe", () => {
    expect(() => packOrbits("<html>Busy</html>", now, 1)).toThrow("no NORAD_CAT_ID");
    expect(() => packOrbits(`${header}\nISS,${orbit.replace("51.6312", "")}`, now, 1)).toThrow(
      "Can't read this satellite",
    );
    expect(() => packOrbits(`${header}\nISS,${orbit}`, now)).toThrow("Only 1 satellites");
  });
});

describe("packing the catalogue", () => {
  const header =
    "OBJECT_NAME,OBJECT_ID,NORAD_CAT_ID,OBJECT_TYPE,OPS_STATUS_CODE,OWNER,LAUNCH_DATE,LAUNCH_SITE,DECAY_DATE,PERIOD,INCLINATION,APOGEE,PERIGEE,RCS,DATA_STATUS_CODE,ORBIT_CENTER,ORBIT_TYPE";

  const orgs = [
    "#Code\tName\tEName",
    "# Updated 2026 Dec 14",
    "GSFC\tNASA Goddard\t-",
    "LMSC\tLockheed,\t-",
    "SPX\tSpX\tSpaceX Corp. (Seattle)",
  ].join("\n");
  const active = [
    "#JCAT\tOwner\tManu\tLaunchMass\tClass\tCategory",
    "S20580    \tGSFC/ESA\tLMSC?\t   10843.000 \tC\tAST*",
    "S100882\t-\tSPX\t13055.46\t-\tSS/COM?",
    "A09999\tGSFC\tLMSC\t1\tC\tAST",
  ].join("\n");

  it("keeps launch, owner, status and what it's docked to", () => {
    const csv = `${header}
HST,1990-037B,20580,PAY,+,US,1990-04-24,AFETR,,93.96,28.47,469,467,28.0799,,EA,ORB
CREW DRAGON 13,2026-226A,100882,PAY,+,US,2026-10-01,AFETR,,92.91,51.63,422,412,,,25544,DOC
`;
    expect(JSON.parse(packCatalog(csv, active, orgs, now, 1)).satellites).toEqual([
      [
        20580,
        "1990-04-24",
        "AFETR",
        "US",
        "+",
        "EA",
        "NASA Goddard",
        "Lockheed",
        10843,
        "AST",
        "C",
      ],
      [
        100882,
        "2026-10-01",
        "AFETR",
        "US",
        "+",
        "25544",
        "",
        "SpaceX Corp.",
        13055.5,
        "SS/COM",
        "",
      ],
    ]);
  });

  it("accepts gaps but not a missing number", () => {
    const row = (id: string) => `NEW,2026-001A,${id},PAY,+,,,,,,,,,,,EA,ORB`;
    expect(
      JSON.parse(packCatalog(`${header}\n${row("5")}`, active, orgs, now, 1)).satellites,
    ).toEqual([[5, "", "", "", "+", "EA", "", "", 0, "", ""]]);
    expect(() => packCatalog(`${header}\n${row("")}`, active, orgs, now, 1)).toThrow("Can't read");
  });
});
