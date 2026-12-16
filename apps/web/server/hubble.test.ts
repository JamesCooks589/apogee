import { expect, it } from "vitest";
import { parseProposal, readNames, readTimeline, readTitles } from "./hubble";

const HEADER = `
11-Dec-2026 18:24:03  ---   HST  Observing  Timeline  Report  for  SMS:   263477C8   ---  Page 1

         Begin UT End  UT   SU Id    Investigat Exp #  Target                         Instrume Mode   Apertures    Elements     Time(sec) OB AL EX O#
-------- -------- --------  -------  ---------- ------ ----------                     -------- ------ ------------ ------------ --------- -- -- -- --
`;
const row = (
  ...[time, visit, target, instrument, mode, aperture, filter]: [
    ...[string, string, string, string, string, string, string],
  ]
) =>
  `${time}  ${visit}  Somebody   01-001 ${target.padEnd(30)} ${instrument.padEnd(8)} ${mode.padEnd(6)} ${aperture.padEnd(12)} ${filter.padEnd(12)}    100.00  01 01 01 A1`;
const timeline = (...rows: string[]) => readTimeline(HEADER + rows.join("\n"));

it("joins exposures into visits, with checks only in between", () => {
  const visits = timeline(
    row("2026.348 01:00:00 01:20:00", "1827817", "BIAS", "STIS/CCD", "ACCUM", "F28X50LP", "MIRVIS"),
    row("2026.348 01:15:00 01:20:00", "1826201", "NGC-104", "ACS/WFC", "ACCUM", "WFC", "F606W"),
    "                                                                    CLEAR2L",
    row("2026.348 01:30:00 01:40:00", "1827817", "DARK", "STIS/CCD", "ACCUM", "F28X50LP", "MIRVIS"),
    row("2026.348 02:50:00 03:00:00", "1826201", "NGC-104", "ACS/WFC", "ACCUM", "WFC", "F502N"),
    row("2026.348 02:50:00 03:00:00", "1899901", "ANY", "WFC3/UVI", "ACCUM", "UVIS", "F606W"),
  );
  expect(visits).toEqual([
    { id: "", start: "2026-12-14T01:00:00.000Z", minutes: 15, mode: "Calibration" },
    {
      id: "18262:01",
      start: "2026-12-14T01:15:00.000Z",
      minutes: 105,
      mode: "ACS Imaging",
      target: "NGC-104",
    },
  ]);
});

it("counts finding a nearby star first as part of the visit, and runs past midnight", () => {
  const [visit, ...others] = timeline(
    row("2026.365 23:40:00 23:45:00", "1810904", "OFFSET-STAR", "STIS/CCD", "ACQ", "F28", "MIRVIS"),
    row(
      "2026.365 23:50:00 00:30:00",
      "1810904",
      "SN-2024GGI",
      "STIS/MA1",
      "TIME-T",
      "52X",
      "G140L",
    ),
  );
  expect(others).toEqual([]);
  expect(visit).toMatchObject({ target: "SN-2024GGI", minutes: 50, mode: "STIS Spectroscopy" });
});

it("finds the weekly timelines, newest first", () => {
  const page = ["2021_timelines/", "timeline_12_20_26", "timeline_01_04_27", "timeline_12_13_26"]
    .map((name) => `<a href="${name}">${name}</a>`)
    .join("\n");
  expect(readNames(page)).toEqual(["timeline_01_04_27", "timeline_12_20_26", "timeline_12_13_26"]);
  expect(() => readNames("Moved")).toThrow("No timelines");
});

it("reads the titles at the end", () => {
  const end = `
     Id    Id      Investigator       Proposal Title
     ----- ----    ---------------    ------------------------------
     17816 FDT     Arav               The largest BAL acceleration: testing disk wind models
     POINT 0WF                        SPSS GENERIC POINTING PROPOSAL`;
  expect(readTitles(end)).toEqual({
    17816: "The largest BAL acceleration: testing disk wind models",
  });
});

const RULE = "-".repeat(132);
const moving = (
  name: string,
  about: string,
  level: string,
) => `TARGET NUMBER:    1         TARGET NAME: ${name}
${RULE}
TARGET DESCRIPTION: ${about}
${RULE}
           TARGET POSITION LEVEL 1                                         TARGET POSITION LEVEL 2

    ${level}

${RULE}
           TARGET POSITION LEVEL 3                                         WINDOWS

                                                                    CML OF STD=SATURN FROM EARTH BETWEEN 80 250
${RULE}`;

it("reads a proposal's title and targets", () => {
  const { title, places } = parseProposal(`Title
Unveiling the energy flow from Jupiter's magnetosphere
to aurora
${RULE}
TARGET LIST    Fixed Targets
${RULE}
430 CLUTCH-TARGE GALAXY, HIGH REDSHIFT   RA=09H58M53.2861S,               J2000             F225W depth = 25.7
    T-NF-NEW-ACS GALAXY                  DEC=+01D57'58.09"                                  26.1, F435W
    -PRIMARY
    Reference Frame: ICRS    Extended: YES
${RULE}
10  2MASS-J04322 STAR, BROWN DWARF, M    RA=04H32M23.3108S +/-            J2000             V = 19.28
    329+2403013  V-IV                    0.0000887", DEC=-00D03'1.46" +/-
                                         0.0000585"
    Reference Frame: ICRS    Extended: NO
${RULE}
${moving("JUPITER-AURORA", "PLANET JUPITER", "STD=JUPITER")}
${moving("EUROPA-DISK", "SATELLITE Europa", "STD=JUPITER".padEnd(64) + "STD=EUROPA")}
${moving("ENNOMOS", "ASTEROID Trojan Asteroid (4709) Ennomos", "TYPE=ASTEROID, A=5.27")}
${moving("6993", "ASTEROID Active Asteroid", "TYPE=ASTEROID, A=3.10")}
${moving("ATLAS", "COMET C/2025 N1", "TYPE=COMET, Q=1.35")}
`);
  expect(title).toBe("Unveiling the energy flow from Jupiter's magnetosphere to aurora");
  const clutch = { ra: 149.722, dec: 1.9661, keywords: "GALAXY, HIGH REDSHIFT GALAXY" };
  expect(Object.fromEntries(places)).toEqual({
    clutchtargetnfnewacsprimary: clutch,
    // Timelines only have room for this much.
    clutchtargetnfnewacsprim: clutch,
    "2massj043223292403013": { ra: 68.0971, dec: -0.0504, keywords: "STAR, BROWN DWARF, M V-IV" },
    jupiteraurora: { command: "599", keywords: "PLANET JUPITER" },
    europadisk: { command: "502", keywords: "SATELLITE Europa" },
    ennomos: { command: "4709;", keywords: "ASTEROID Trojan Asteroid (4709) Ennomos" },
    "6993": { command: "6993;", keywords: "ASTEROID Active Asteroid" },
    atlas: { command: "DES=C/2025 N1;CAP", keywords: "COMET C/2025 N1" },
  });
});
