import { serve, type SavedFile } from "../server/store.js";

/** The saved files the site reads, by address, such as /api/hubble. */
const FILES = new Set(["orbits", "catalog", "deep-space", "moon", "webb", "hubble", "chandra"]);

/** One function for all of them, as the free plan allows only 12 in all. */
export const GET = (request: Request) => {
  const name = new URL(request.url).pathname.split("/").pop() ?? "";
  if (!FILES.has(name)) return new Response("Not found", { status: 404 });
  return serve(`${name}.json` as SavedFile);
};
