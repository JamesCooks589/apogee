/**
 * Downloads every active satellite's orbit from CelesTrak and packs it into the app's snapshot
 * format. Used by the scheduled job and by `pnpm snapshot`.
 *
 * CelesTrak's usage policy (https://celestrak.org/usage-policy.php) asks for CSV, at most one
 * download per two-hour update, and no repeat requests after an error. Breaking it gets us blocked.
 */
const SOURCE = "https://celestrak.org/NORAD/elements/gp.php?GROUP=active&FORMAT=csv";

export const UPDATE_CYCLE = 2 * 60 * 60 * 1000;

/** There are about 17,000. Far fewer means something is wrong with the download. */
const FEWEST_EXPECTED = 10_000;

/** Column order of each satellite's row. Keep in step with src/satellites/snapshot.ts. */
const FIELDS = [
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
const TEXT_FIELDS = new Set(["OBJECT_NAME", "OBJECT_ID", "EPOCH"]);

/** One request, with no retries or redirects. Anything but a clean answer is an error. */
export async function downloadOrbits(): Promise<string> {
  const response = await fetch(SOURCE, { redirect: "error", signal: AbortSignal.timeout(45_000) });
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

/** Turns CelesTrak's CSV into the snapshot JSON, or throws if it doesn't look right. */
export function packSnapshot(csv: string, fetchedAt: Date, fewest = FEWEST_EXPECTED): string {
  const [header = "", ...lines] = csv.trim().split(/\r?\n/);
  const names = header.split(",");
  const columns = FIELDS.map((field) => {
    const index = names.indexOf(field);
    if (index === -1) throw new Error(`CelesTrak's data has no ${field} column`);
    return { index, isText: TEXT_FIELDS.has(field) };
  });

  const rows = lines.map((line) => {
    const cells = splitLine(line);
    return columns.map(({ index, isText }) => {
      const cell = cells[index];
      const value = isText ? cell : Number(cell);
      if (!cell || Number.isNaN(value)) throw new Error(`Can't read this satellite: ${line}`);
      return value;
    });
  });
  if (rows.length < fewest) throw new Error(`Only ${rows.length} satellites in the download`);

  // One satellite per line, so changes to the committed copy stay readable.
  const start = JSON.stringify({ fetchedAt: fetchedAt.toISOString(), fields: FIELDS }).slice(0, -1);
  return `${start},"satellites":[\n${rows.map((row) => JSON.stringify(row)).join(",\n")}\n]}\n`;
}
