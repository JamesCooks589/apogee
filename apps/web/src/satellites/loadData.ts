import type { CatalogFile } from "./catalog";
import type { Snapshot } from "./snapshot";

/** Give up on the live copy after this long, rather than hold up the page. */
const PATIENCE = 8000;

interface DataFile {
  fetchedAt: string;
  satellites: unknown[];
}

async function fetchFile<File extends DataFile>(url: string): Promise<File> {
  const response = await fetch(url, { signal: AbortSignal.timeout(PATIENCE) });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  const file = (await response.json()) as Partial<File>;
  if (!file.fetchedAt || !file.satellites?.length) throw new Error(`${url} has no satellites`);
  return file as File;
}

/** The live copy, or the one built into the site when that isn't available. */
async function fetchLatest<File extends DataFile>(live: string, builtIn: string): Promise<File> {
  try {
    return await fetchFile<File>(live);
  } catch (error) {
    // Expected with `pnpm dev`, which has no server side.
    console.info("Using the built-in data.", error);
    return fetchFile<File>(builtIn);
  }
}

/** Every satellite's orbit. */
export function loadSnapshot(base: string): Promise<Snapshot> {
  return fetchLatest(`${base}api/orbits`, `${base}data/satellites.json`);
}

/** Launch and owner details. */
export function loadCatalog(base: string): Promise<CatalogFile> {
  return fetchLatest(`${base}api/catalog`, `${base}data/catalog.json`);
}
