import type { Snapshot } from "./snapshot";

/** Give up on the live orbits after this long, rather than hold up the page. */
const PATIENCE = 8000;

async function fetchSnapshot(url: string): Promise<Snapshot> {
  const response = await fetch(url, { signal: AbortSignal.timeout(PATIENCE) });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  const snapshot = (await response.json()) as Partial<Snapshot>;
  if (!snapshot.fetchedAt || !snapshot.satellites?.length) throw new Error(`${url} has no orbits`);
  return snapshot as Snapshot;
}

/** The latest orbits, or the copy built into the site when those aren't available. */
export async function loadSnapshot(base: string): Promise<Snapshot> {
  try {
    return await fetchSnapshot(`${base}api/orbits`);
  } catch (error) {
    // Expected with `pnpm dev`, which has no server side.
    console.info("Using the built-in orbits.", error);
    return fetchSnapshot(`${base}data/satellites.json`);
  }
}
