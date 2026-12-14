import { get, put } from "@vercel/blob";

const PATH = "orbits.json";

/** The latest saved snapshot, or null if there isn't one yet. */
export async function readOrbits() {
  const result = await get(PATH, { access: "private", useCache: false });
  return result?.statusCode === 200 ? result : null;
}

export async function saveOrbits(snapshot: string) {
  await put(PATH, snapshot, {
    access: "private",
    allowOverwrite: true,
    contentType: "application/json",
  });
}
