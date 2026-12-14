import { readOrbits } from "../server/store.js";

/** The latest orbits, cached by Vercel so most visits never reach this function. */
export async function GET(): Promise<Response> {
  const saved = await readOrbits();
  if (!saved) return new Response("No orbits saved yet", { status: 404 });
  return new Response(saved.stream, {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=600",
      "Vercel-CDN-Cache-Control": "max-age=1800, stale-while-revalidate=86400",
    },
  });
}
