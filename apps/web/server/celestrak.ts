import { ACTIVE_URL, LAUNCHES_URL, ORGS_URL, PAYLOAD_URLS, readGcat, readRockets } from "./gcat.js";

/**
 * Downloads packed into the formats the app reads, mostly from CelesTrak. Used by the scheduled
 * jobs and by `pnpm snapshot`.
 *
 * CelesTrak's usage policy (https://celestrak.org/usage-policy.php) asks for CSV, at most one
 * download per update, and no repeat requests after an error. Breaking it gets us blocked.
 */

const HOUR = 60 * 60 * 1000;

/** There are about 17,000. Far fewer means something is wrong with the download. */
const FEWEST_EXPECTED = 10_000;

export interface Source {
  /** Don't download again until the last copy is at least this old, in milliseconds. */
  minAge: number;
  /**
   * Downloads everything and turns it into the app's JSON, or throws if it doesn't look right. The
   * last copy can save it from downloading things that don't change.
   */
  build: (previous?: string) => Promise<string>;
}

/** Every active satellite's orbit. CelesTrak checks for new ones every two hours. */
export const orbits: Source = {
  minAge: 2 * HOUR,
  build: async () => {
    const csv = await download(
      "https://celestrak.org/NORAD/elements/gp.php?GROUP=active&FORMAT=csv",
    );
    return packOrbits(csv, new Date());
  },
};

/** What each active satellite is for, who runs it, and its launch. The sources change daily. */
export const catalog: Source = {
  minAge: 20 * HOUR,
  build: async () => {
    const [csv, active, orgs, launches, ...payloads] = await Promise.all([
      download("https://celestrak.org/satcat/records.php?GROUP=active&FORMAT=CSV"),
      download(ACTIVE_URL),
      download(ORGS_URL),
      download(LAUNCHES_URL),
      ...PAYLOAD_URLS.map(download),
    ]);
    return packCatalog(csv, { active, payloads, orgs, launches }, new Date());
  },
};

/** One request, with no retries or redirects. Anything but a clean answer is an error. */
async function download(url: string): Promise<string> {
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(45_000) });
  const body = await response.text();
  if (response.status !== 200) {
    throw new Error(`${url} answered ${response.status}: ${body.slice(0, 300)}`);
  }
  return body;
}

function splitLine(line: string): string[] {
  if (!line.includes('"')) return line.split(",");
  const cells = line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g);
  return Array.from(cells, ([, quoted, bare]) => quoted?.replaceAll('""', '"') ?? bare ?? "");
}

/** Reads the named columns from every line. Throws if one is missing or the file is too short. */
function readColumns(csv: string, fields: string[], fewest: number): string[][] {
  const [header = "", ...lines] = csv.trim().split(/\r?\n/);
  const names = header.split(",");
  const columns = fields.map((field) => {
    const index = names.indexOf(field);
    if (index === -1) throw new Error(`CelesTrak's data has no ${field} column`);
    return index;
  });
  if (lines.length < fewest) throw new Error(`Only ${lines.length} satellites in the download`);
  return lines.map((line) => {
    const cells = splitLine(line);
    return columns.map((index) => cells[index] ?? "");
  });
}

function toNumber(cell: string, row: string[]): number {
  if (!cell || Number.isNaN(Number(cell))) {
    throw new Error(`Can't read this satellite: ${row.join(",")}`);
  }
  return Number(cell);
}

/** One satellite per line, so changes to the committed copy stay readable. */
function toJson(fetchedAt: Date, fields: string[], rows: unknown[][]): string {
  const start = JSON.stringify({ fetchedAt: fetchedAt.toISOString(), fields }).slice(0, -1);
  return `${start},"satellites":[\n${rows.map((row) => JSON.stringify(row)).join(",\n")}\n]}\n`;
}

/** Column order of each satellite's row. Keep in step with src/satellites/snapshot.ts. */
const ORBIT_FIELDS = [
  "NORAD_CAT_ID",
  "OBJECT_NAME",
  "OBJECT_ID",
  "EPOCH",
  "MEAN_MOTION",
  "ECCENTRICITY",
  "INCLINATION",
  "RA_OF_ASC_NODE",
  "ARG_OF_PERICENTER",
  "MEAN_ANOMALY",
  "BSTAR",
  "MEAN_MOTION_DOT",
  "MEAN_MOTION_DDOT",
];
const ORBIT_TEXT = new Set(["OBJECT_NAME", "OBJECT_ID", "EPOCH"]);

/** Turns CelesTrak's orbits into the app's JSON, or throws if they don't look right. */
export function packOrbits(csv: string, fetchedAt: Date, fewest = FEWEST_EXPECTED): string {
  const rows = readColumns(csv, ORBIT_FIELDS, fewest).map((row) =>
    row.map((cell, column) => {
      if (!ORBIT_TEXT.has(ORBIT_FIELDS[column]!)) return toNumber(cell, row);
      if (!cell) throw new Error(`Can't read this satellite: ${row.join(",")}`);
      return cell;
    }),
  );
  return toJson(fetchedAt, ORBIT_FIELDS, rows);
}

/** Column order of each satellite's row. Keep in step with src/satellites/catalog.ts. */
const CATALOG_FIELDS = [
  "NORAD_CAT_ID",
  "LAUNCH_DATE",
  "LAUNCH_SITE",
  "OWNER",
  "OPS_STATUS_CODE",
  // Normally EA for Earth. For a docked spacecraft, the number of what it's docked to.
  "ORBIT_CENTER",
];

/** Added after those, from GCAT. */
const GCAT_FIELDS = [
  "OPERATOR",
  "MAKER",
  "MASS_KG",
  "CATEGORY",
  "CLASS",
  "DESIGN",
  "STOPPED",
  "ROCKET",
];

/** Adds GCAT's details to CelesTrak's. Gaps are fine: the app leaves out what isn't known. */
export function packCatalog(
  csv: string,
  gcat: { active: string; payloads: string[]; orgs: string; launches: string },
  fetchedAt: Date,
  fewest = FEWEST_EXPECTED,
): string {
  const details = readGcat(gcat.active, gcat.payloads, gcat.orgs);
  if (details.size < fewest) throw new Error(`Only ${details.size} satellites in GCAT`);
  const rockets = readRockets(gcat.launches);
  if (rockets.size < fewest) throw new Error(`Only ${rockets.size} launches in GCAT`);
  const rows = readColumns(csv, CATALOG_FIELDS, fewest).map((row) => {
    const id = toNumber(row[0]!, row);
    const more = details.get(id);
    return [
      id,
      ...row.slice(1),
      more?.operator ?? "",
      more?.maker ?? "",
      more?.mass ?? 0,
      more?.category ?? "",
      more?.operatorClass ?? "",
      more?.design ?? "",
      more?.stopped ?? 0,
      rockets.get(id) ?? "",
    ];
  });
  return toJson(fetchedAt, [...CATALOG_FIELDS, ...GCAT_FIELDS], rows);
}
