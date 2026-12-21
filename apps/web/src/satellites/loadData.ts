import type { OrbitersFile } from "../deepspace/orbiters";
import type { DeepSpaceFile } from "../deepspace/positions";
import type { Schedule } from "../deepspace/schedule";
import type { CatalogFile } from "./catalog";
import type { Snapshot } from "./snapshot";

/** Give up on the live copy after this long, rather than hold up the page. */
const PATIENCE = 8000;
/** The built-in copy is the last resort, so a slow connection gets far longer to fetch it. */
const LAST_PATIENCE = 60_000;

interface DataFile {
  fetchedAt: string;
  /** What each column of a row is. */
  fields?: string[];
  satellites?: unknown[];
  bodies?: { start?: string }[];
  visits?: unknown[];
}

async function fetchFile<File extends DataFile>(url: string, patience: number): Promise<File> {
  const response = await fetch(url, { signal: AbortSignal.timeout(patience) });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  const file = (await response.json()) as Partial<File>;
  const contents = file.satellites ?? file.bodies ?? file.visits;
  if (!file.fetchedAt || !contents?.length) throw new Error(`${url} has nothing in it`);
  return file as File;
}

/**
 * The live copy, or the one built into the site when that isn't available. The live one can also be
 * from before a column was added, until its job next runs.
 */
async function fetchLatest<File extends DataFile>(
  live: string,
  builtIn: string,
  isCurrent: (file: DataFile) => boolean = () => true,
): Promise<File> {
  try {
    const file = await fetchFile<File>(live, PATIENCE);
    if (!isCurrent(file)) throw new Error(`${live} is in an older format`);
    return file;
  } catch (error) {
    // Expected with `pnpm dev`, which has no server side.
    console.info("Using the built-in data.", error);
    return fetchFile<File>(builtIn, LAST_PATIENCE);
  }
}

/** Every satellite's orbit. */
export function loadSnapshot(base: string): Promise<Snapshot> {
  return fetchLatest(`${base}api/orbits`, `${base}data/satellites.json`);
}

/** Launch details, and what each satellite is for. */
export function loadCatalog(base: string): Promise<CatalogFile> {
  return fetchLatest(
    `${base}api/catalog`,
    `${base}data/catalog.json`,
    (file) => file.fields?.includes("ROCKET") ?? false,
  );
}

/** Where the Moon and the telescopes at L2 are, day by day. */
export function loadDeepSpace(base: string): Promise<DeepSpaceFile> {
  return fetchLatest(
    `${base}api/deep-space`,
    `${base}data/deep-space.json`,
    (file) => file.bodies?.[0]?.start !== undefined,
  );
}

/** Where the spacecraft orbiting the Moon are. */
export function loadOrbiters(base: string): Promise<OrbitersFile> {
  return fetchLatest(`${base}api/moon`, `${base}data/moon.json`);
}

/** What Webb is scheduled to look at. */
export function loadWebbSchedule(base: string): Promise<Schedule> {
  return fetchLatest(`${base}api/webb`, `${base}data/webb.json`);
}

/** The same for Hubble. */
export function loadHubbleSchedule(base: string): Promise<Schedule> {
  return fetchLatest(`${base}api/hubble`, `${base}data/hubble.json`);
}

/** And Chandra. */
export function loadChandraSchedule(base: string): Promise<Schedule> {
  return fetchLatest(`${base}api/chandra`, `${base}data/chandra.json`);
}
