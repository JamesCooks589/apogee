import { describe, expect, it } from "vitest";
import { packCatalog, packOrbits } from "./celestrak";
import { tidyRocket } from "./gcat";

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
  const payloads = [
    [
      "#JCAT\tName\tLDate\tTDate\tProgram\tClass\tCategory",
      "S20580\tHST\t1990 Apr 24\t*\tHST\tC\tAST",
      "S25560\tSWAS\t1998 Dec  6\t2005 Aug?\tSMEX\tC\tAST*",
      "S25398\tWESTPAC\t1998 Jul 10\t1998 Jul 10\t-\tC\tGEOD",
      "S44065\tS5\t2019 Feb 22\t2019 Mar?\t-\tB\tIMG",
      "S22195\tLAGEOS 2\t1992 Oct 22\t1992 Oct 23\t-\tC\tGEOD",
      "S53105\tLARES 2\t2022 Jul 13\t2022 Jul 14?\t-\tC\tTECH",
    ].join("\n"),
    [
      "#JCAT\tName\tLDate\tTDate\tProgram\tClass\tCategory",
      "S100001\tStarlink 1\t2026 Oct  1\t*\tStarlink 1.0V2\tB\tCOM",
      "S100002\tStarlink 2\t2026 Oct  1\t*\tStarlink 2MO S4\tB\tCOM",
      "S100003\tStarlink 3\t2026 Oct  1\t*\tStarlink 2M D1\tB\tCOM",
      "S100004\tStarlink 4\t2026 Oct  1\t*\tStarlink 3 S1\tB\tCOM",
    ].join("\n"),
  ];
  const launches = [
    "#Launch_Tag\tPiece\tJCAT\tLV_Type",
    "1990-037\t1990-037B\tS20580\tSpace Shuttle",
    "2026-226\t2026-226A\tS100882   \tFalcon 9",
    "1998-043\t1998-043F\tS25398\tZenit-2",
  ].join("\n");
  const gcat = { active, payloads, orgs, launches };
  const row = (id: string) => `NEW,2026-001A,${id},PAY,+,,,,,,,,,,,EA,ORB`;
  const pack = (csv: string) => JSON.parse(packCatalog(csv, gcat, now, 1)).satellites;

  it("keeps launch, owner, status and what it's docked to", () => {
    const csv = `${header}
HST,1990-037B,20580,PAY,+,US,1990-04-24,AFETR,,93.96,28.47,469,467,28.0799,,EA,ORB
CREW DRAGON 13,2026-226A,100882,PAY,+,US,2026-10-01,AFETR,,92.91,51.63,422,412,,,25544,DOC
`;
    expect(pack(csv)).toEqual([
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
        "",
        0,
        "Space Shuttle",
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
        "",
        0,
        "Falcon 9",
      ],
    ]);
  });

  it("accepts gaps but not a missing number", () => {
    expect(pack(`${header}\n${row("5")}`)).toEqual([
      [5, "", "", "", "+", "EA", "", "", 0, "", "", "", 0, ""],
    ]);
    expect(() => pack(`${header}\n${row("")}`)).toThrow("Can't read");
  });

  it("knows what a satellite was for, and when it may have stopped, once it leaves the active list", () => {
    expect(pack(`${header}\n${row("25560")}`)[0].slice(9, 13)).toEqual(["AST", "C", "", 2005]);
    expect(pack(`${header}\n${row("25398")}`)[0].slice(9, 13)).toEqual(["GEOD", "C", "", 0]);
  });

  it.each([
    ["44065", 2019],
    // Balls of mirrors, with nothing in them to stop.
    ["22195", 0],
    ["53105", 0],
  ])("knows whether %s stopped in the year it launched", (id, stopped) => {
    expect(pack(`${header}\n${row(id)}`)[0][12]).toBe(stopped);
  });

  it("tells the designs of Starlink apart", () => {
    const csv = [header, ...[1, 2, 3, 4].map((n) => row(`10000${n}`))].join("\n");
    expect(pack(csv).map((satellite: unknown[]) => satellite[11])).toEqual([
      "1.0",
      "2MO",
      "2M D",
      "3",
    ]);
  });
});

it.each([
  ["Falcon 9", "Falcon 9"],
  ["Chang Zheng 2C/YZ-1S", "Long March 2C"],
  ["Soyuz-2-1B", "Soyuz 2"],
  ["Soyuz-ST-A", "Soyuz 2"],
  ["Soyuz-FG", "Soyuz-FG"],
  ["Ariane 5ECA+", "Ariane 5"],
  ["Delta 7925-9.5", "Delta II"],
  ["Delta 4M+(5,4)", "Delta IV"],
  ["Titan 401B/Centaur", "Titan IV"],
  ["GSLV Mk II", "GSLV"],
  ["GSLV Mk III", "LVM3"],
  ["Proton-M/Briz-M", "Proton-M"],
  ["Lijian-1", "Kinetica-1"],
])("calls the rocket %s %s", (type, name) => {
  expect(tidyRocket(type)).toBe(name);
});
