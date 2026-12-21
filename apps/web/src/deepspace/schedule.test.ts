import { expect, it } from "vitest";
import { aimAt, kindOf, momentAt, nameOf, skyDirection, workOf, type Visit } from "./schedule";

const at = (hour: number) => Date.UTC(2026, 11, 15) + hour * 3_600_000;
const visit = (hour: number, minutes: number, more: Partial<Visit> = {}): Visit => ({
  id: `1:${hour}:1`,
  start: new Date(at(hour)).toISOString(),
  minutes,
  mode: "NIRCam Imaging",
  ...more,
});
const first = visit(2, 60, { ra: 0, dec: 0 });
const dark = visit(4, 60, { mode: "NIRCam Dark" });
const second = visit(6, 60, { ra: 90, dec: 0 });
const schedule = { fetchedAt: "", programmes: {}, visits: [first, dark, second] };

it("says what's on, what's next, and when the schedule doesn't cover a time", () => {
  expect(momentAt(schedule, at(1))).toBeUndefined();
  expect(momentAt(schedule, at(2))).toEqual({ now: first, next: dark });
  expect(momentAt(schedule, at(3.5))).toEqual({ now: undefined, next: dark });
  expect(momentAt(schedule, at(6.5))).toEqual({ now: second, next: undefined });
  expect(momentAt(schedule, at(7.5))).toBeUndefined();
});

it("keeps to the target while another instrument is being checked", () => {
  const long = visit(2, 120, { target: "M-51", ra: 0, dec: 0 });
  const check = visit(3, 30);
  const overlapping = { ...schedule, visits: [long, check, second] };
  expect(momentAt(overlapping, at(3.2))).toEqual({ now: long, next: second });
  expect(momentAt(overlapping, at(3.8))!.now).toBe(long);
  expect(momentAt({ ...schedule, visits: [check, second] }, at(3.2))!.now).toBe(check);
});

it("points at the target, and turns to the next one just before it starts", () => {
  expect(aimAt(schedule, at(2.5))).toEqual({ direction: skyDirection(0, 0), steady: true });
  const waiting = aimAt(schedule, at(4.5))!;
  expect(waiting.steady).toBe(false);
  expect(waiting.direction.angleTo(skyDirection(0, 0))).toBeCloseTo(0);
  // Twenty minutes into a turn of forty.
  const turning = aimAt(schedule, at(5 + 40 / 60))!;
  expect(turning.direction.angleTo(skyDirection(45, 0))).toBeCloseTo(0);
  expect(aimAt(schedule, at(6))!.direction.angleTo(skyDirection(90, 0))).toBeCloseTo(0);
  expect(aimAt(schedule, at(9))).toBeUndefined();
});

it("puts the north pole of the sky above Earth's", () => {
  expect(skyDirection(123, 90).y).toBeCloseTo(1);
});

it.each([
  [{ category: "Star", keywords: "Supernovae" }, "An exploding star"],
  [{ category: "Galaxy", keywords: "Disk galaxies" }, "A galaxy"],
  [{ category: "Solar System", keywords: "Satellite", target: "Europa" }, "A moon"],
  [{ category: "Solar System", target: "Europa_sky" }, "Empty sky, to compare with"],
  [{ category: "Star", keywords: "Exoplanet Systems, F stars" }, "A star with planets"],
  [{ category: "Solar System", keywords: "Planet" }, "A planet"],
  [{ target: "z6uf", mode: "NIRSpec MultiObject Spectroscopy" }, "Many faint objects at once"],
  [{ category: "Unidentified", keywords: "Blank field" }, "A patch of sky"],
  // From Hubble's proposals.
  [{ keywords: "STELLAR CLUSTER, GLOBULAR CLUSTER" }, "A ball of ancient stars"],
  [{ keywords: "GALAXY, QSO" }, "A galaxy outshone by its black hole"],
  [{ keywords: "GALAXY, HIGH REDSHIFT GALAXY" }, "A very distant galaxy"],
  [{ keywords: "GALAXY, DISK, SPIRAL" }, "A spiral galaxy"],
  [{ keywords: "STAR, DA" }, "The core of a dead star"],
  [{ keywords: "STAR, M V-IV, EXTRA-SOLAR PLANETARY SYSTEM" }, "A star with planets"],
  [{ keywords: "PLANET JUPITER" }, "A planet"],
  [{ keywords: "OFFSET Jupiter at 1 degree from FOV" }, "The sky beside a planet"],
  // From Chandra's catalogue.
  [
    { category: "SN, SNR AND ISOLATED NS", target: "Cassiopeia A" },
    "What’s left of an exploded star",
  ],
  [{ category: "SN, SNR AND ISOLATED NS", target: "PSR J1101-6101" }, "A spinning neutron star"],
  [{ category: "SN, SNR AND ISOLATED NS", target: "SN2016czt" }, "An exploding star"],
  [
    { category: "ACTIVE GALAXIES AND QUASARS", target: "MKN421" },
    "A galaxy with a busy black hole",
  ],
  [{ category: "SOLAR SYSTEM AND EXOPLANETS", target: "Jupiter" }, "A planet"],
  [{ category: "SOLAR SYSTEM AND EXOPLANETS", target: "HD 189733" }, "A star with planets"],
  [{ category: "STARS AND WD", target: "OMC 2" }, "A cloud of gas and dust"],
  [{ category: "STARS AND WD", target: "HD 25825" }, "A star"],
  [{ category: "CLUSTERS OF GALAXIES", target: "Perseus Cluster" }, "A cluster of galaxies"],
  [{ category: "NORMAL GALAXIES", target: "NGC3079" }, "A galaxy"],
])("describes %o", (about, kind) => {
  expect(kindOf(visit(1, 1, about))).toBe(kind);
});

it.each([
  ["NIRSpec MultiObject Spectroscopy", "Splitting the light of many objects into colours"],
  ["MIRI Coronagraphic Imaging", "Blocking out a bright star to see what’s beside it"],
  ["NIRSpec Dark", "Checking its instruments"],
  ["NIRSpec Bright Object Time Series", "Watching its light change"],
])("describes %s", (mode, work) => {
  expect(workOf(visit(1, 1, { mode }))).toBe(work);
});

it.each([
  ["NGC-104", "NGC 104, 47 Tucanae"],
  ["MESSIER-086", "Messier 86"],
  ["M-51", "Messier 51, the Whirlpool Galaxy"],
  ["JUPITER-AURORA-SOUTH1", "Jupiter"],
  ["-11-LMI", "11-LMI"],
  ["SDSS-J130600.68+000125.0", "SDSS-J130600.68+000125.0"],
  ["bet_Pic", "bet Pic"],
])("calls %s %s", (target, name) => {
  expect(nameOf(target)).toBe(name);
});
