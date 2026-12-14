import { afterEach, expect, it, vi } from "vitest";
import { loadSnapshot } from "./loadSnapshot";

const snapshot = (fetchedAt: string) => ({ fetchedAt, satellites: [[25544]] });

function serve(responses: Record<string, () => Response>) {
  vi.spyOn(console, "info").mockImplementation(() => undefined);
  vi.stubGlobal("fetch", async (url: string) => {
    const respond = responses[url];
    if (!respond) throw new TypeError("Failed to fetch");
    return respond();
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const builtIn = { "/data/satellites.json": () => Response.json(snapshot("built in")) };

it("uses the live orbits when they're there", async () => {
  serve({ ...builtIn, "/api/orbits": () => Response.json(snapshot("live")) });
  expect((await loadSnapshot("/")).fetchedAt).toBe("live");
});

it.each([
  ["nothing is saved yet", () => new Response("No orbits saved yet", { status: 404 })],
  ["the answer is a web page", () => new Response("<!doctype html>")],
  ["the answer is empty", () => Response.json({})],
  ["there's no connection", undefined],
])("falls back to the built-in orbits when %s", async (_, respond) => {
  serve({ ...builtIn, ...(respond && { "/api/orbits": respond }) });
  expect((await loadSnapshot("/")).fetchedAt).toBe("built in");
});
