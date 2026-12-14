/**
 * Downloads from CelesTrak, packed into the formats the app reads. Used by the scheduled jobs and by
 * `pnpm snapshot`.
 *
 * CelesTrak's usage policy (https://celestrak.org/usage-policy.php) asks for CSV, at most one
 * download per update, and no repeat requests after an error. Breaking it gets us blocked.
 */

const HOUR = 60 * 60 * 1000;

/** There are about 17,000. Far fewer means something is wrong with the download. */
const FEWEST_EXPECTED = 10_000;

export interface Source {
  url: string;
  /** Don't download again until the last copy is at least this old, in milliseconds. */
  minAge: number;
  /** Turns CelesTrak's CSV into the app's JSON, or throws if it doesn't look right. */
  pack: (csv: string, fetchedAt: Date, fewest?: number) => string;
}

/** Every active satellite's orbit. CelesTrak checks for new ones every two hours. */
export const orbits: Source = {
  url: "https://celestrak.org/NORAD/elements/gp.php?GROUP=active&FORMAT=csv",
  minAge: 2 * HOUR,
  pack: packOrbits,
};

/** Who owns each active satellite, and when and where it was launched. Updated daily. */
export const catalog: Source = {
  url: "https://celestrak.org/satcat/records.php?GROUP=active&FORMAT=CSV",
  minAge: 20 * HOUR,
  pack: packCatalog,
};

/** One request, with no retries or redirects. Anything but a clean answer is an error. */
export async function download({ url }: Source): Promise<string> {
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(45_000) });
  const body = await response.text();
  if (response.status !== 200) {
    throw new Error(`CelesTrak answered ${response.status}: ${body.slice(0, 300)}`);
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

function packOrbits(csv: string, fetchedAt: Date, fewest = FEWEST_EXPECTED): string {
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

/** Gaps are fine here: the app leaves out what isn't known. */
function packCatalog(csv: string, fetchedAt: Date, fewest = FEWEST_EXPECTED): string {
  const rows = readColumns(csv, CATALOG_FIELDS, fewest).map((row) => [
    toNumber(row[0]!, row),
    ...row.slice(1),
  ]);
  return toJson(fetchedAt, CATALOG_FIELDS, rows);
}
