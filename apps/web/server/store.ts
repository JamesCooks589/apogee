import { get, put } from "@vercel/blob";
import type { Source } from "./celestrak.js";

/** The files we keep in Vercel's storage. */
export type SavedFile =
  | "orbits.json"
  | "catalog.json"
  | "deep-space.json"
  | "webb.json"
  | "hubble.json"
  | "chandra.json"
  | "moon.json";

/** The latest saved copy, or null if there isn't one yet. */
async function read(file: SavedFile) {
  const result = await get(file, { access: "private", useCache: false });
  return result?.statusCode === 200 ? result : null;
}

/**
 * Replaces a saved file with a fresh download. If anything goes wrong it throws, which marks the
 * scheduled run as failed and leaves the last good copy in place until the next one.
 */
export async function refresh(file: SavedFile, source: Source) {
  // Preview deployments get schedules too, and would double our downloads.
  if (process.env.VERCEL_ENV !== "production") return;

  const saved = await read(file);
  // Vercel can occasionally deliver a run twice.
  if (saved && Date.now() - saved.blob.uploadedAt.getTime() < source.minAge) {
    console.log(`Skipped: the saved ${file} is still fresh.`);
    return;
  }

  const json = await source.build(saved ? await new Response(saved.stream).text() : undefined);
  await put(file, json, {
    access: "private",
    allowOverwrite: true,
    contentType: "application/json",
  });
  console.log(`Saved ${Math.round(json.length / 1024)} KB to ${file}.`);
}

/** Answers with a saved file, cached by Vercel so most visits never reach the function. */
export async function serve(file: SavedFile): Promise<Response> {
  const saved = await read(file);
  if (!saved) return new Response("Nothing saved yet", { status: 404 });
  return new Response(saved.stream, {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=600",
      "Vercel-CDN-Cache-Control": "max-age=1800, stale-while-revalidate=86400",
    },
  });
}
