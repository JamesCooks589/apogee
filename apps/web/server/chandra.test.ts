import { expect, it } from "vitest";
import { readCatalogue, readNames, readTable, readWeeks } from "./chandra";

const HEADER = `<pre id="schedule">

Seq #  NB  ObsID Constr.          Target                Start        Time   SI   Grat    Active Chips      RA       Dec    Roll   Pitch   Slew   Overlays
------ --- ----- ------- -------------------- --------------------- ----- ------ ---- ----------------- -------- -------- ------ ------ ------ -------------
`;
const link = (text: string) => `<a href="http://cda.cfa.harvard.edu/chaser/x">${text}</a>`;
const ROWS = [
  " ----      40836               CAL-ER (IAT02) 2026:355:03:24:31.189   4.0   --    --                     94.8629  22.6084  80.02 174.35 110.60   ",
  `${link("503498")}     ${link("28354")}    <font color="ff0000">1</font>          PSR J1101-6101 2026:355:05:11:26.817  14.5 ACIS-I NONE       I0,I1,I2,I3 165.4378 -61.0279  59.01  75.80 111.42 ${link("dss")}`,
  " ----      40835               CAL-ER (IAT01) 2026:356:09:14:11.752   0.0   --    --                     93.1900  20.5000  42.84 175.91  67.43   ",
  `${link("790401")}     ${link("33430")}    <font color="ff0000">3</font>                  MKN421 2026:348:02:52:58.865  28.0 ACIS-S LETG          S1,S2,S3 166.1133  38.2088  74.05 107.78  95.93 ${link("dss")}`,
];
const TABLE = `${HEADER}${ROWS.join("\n")}\n\n</pre id="schedule">`;

it("reads a week's schedule, with engineering time in between", () => {
  expect(readTable(TABLE)).toEqual([
    { id: "", start: "2026-12-21T03:24:31.189Z", minutes: 67, mode: "Calibration" },
    {
      id: "28354",
      start: "2026-12-21T05:11:26.817Z",
      minutes: 242,
      mode: "ACIS-I Imaging",
      target: "PSR J1101-6101",
      ra: 165.4378,
      dec: -61.0279,
    },
    {
      id: "33430",
      start: "2026-12-14T02:52:58.865Z",
      minutes: 467,
      mode: "ACIS-S LETG Spectroscopy",
      target: "MKN421",
      ra: 166.1133,
      dec: 38.2088,
    },
  ]);
});

it("finds the weeks on the front page", () => {
  const page = `<p>Intro</p><H4 ALIGN=CENTER>DEC2126A</H4>\n${TABLE}<H4 ALIGN=CENTER>DEC1426A</H4>\n${HEADER}</pre>`;
  const weeks = readWeeks(page);
  expect(weeks.map(([name]) => name)).toEqual(["DEC2126A", "DEC1426A"]);
  expect(weeks[0]![1]).toHaveLength(3);
  expect(weeks[1]![1]).toEqual([]);
});

it("lists older weeks newest first", () => {
  const page = `<A HREF="stschedNOV2326B.html">x</A> <A HREF="stschedJAN0527A.html">y</A>
    <A HREF="stschedDEC0326A.html">z</A>`;
  expect(readNames(page)).toEqual([
    "stschedJAN0527A.html",
    "stschedDEC0326A.html",
    "stschedNOV2326B.html",
  ]);
});

it("reads the catalogue's answer", () => {
  const columns = ["SEQ_NUM", "OBSID", "TARGET_NAME", "CATEGORY", "PROP_TITLE", "OBJ"];
  const text = [
    "# Chandra observation catalogue",
    columns.join("\t"),
    "7\t6N\t50\t225\t120\t9",
    [
      "503602",
      "31568",
      "Cassiopeia A",
      "SN, SNR AND ISOLATED NS",
      "Legacy  X-ray Observations of Cas A",
      "NONE",
    ].join("\t"),
    [
      "600001",
      "30001",
      "Jupiter",
      "SOLAR SYSTEM AND EXOPLANETS",
      "Jupiter's aurorae",
      "JUPITER",
    ].join("\t"),
  ].join("\n");
  expect(Object.fromEntries(readCatalogue(text))).toEqual({
    "31568": {
      target: "Cassiopeia A",
      category: "SN, SNR AND ISOLATED NS",
      title: "Legacy X-ray Observations of Cas A",
      moving: false,
    },
    "30001": {
      target: "Jupiter",
      category: "SOLAR SYSTEM AND EXOPLANETS",
      title: "Jupiter's aurorae",
      moving: true,
    },
  });
});
