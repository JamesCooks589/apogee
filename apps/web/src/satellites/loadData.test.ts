import { afterEach, expect, it, vi } from "vitest";
import { loadCatalog, loadSnapshot } from "./loadData";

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

it("gives the built-in orbits longer than the live ones", async () => {
  const timeout = vi.spyOn(AbortSignal, "timeout");
  serve(builtIn);
  await loadSnapshot("/");
  const [[live], [last]] = timeout.mock.calls as [[number], [number]];
  expect(last).toBeGreaterThan(live * 5);
});

it("only uses a live catalogue with every column", async () => {
  const copy =
    (fetchedAt: string, ...fields: string[]) =>
    () =>
      Response.json({ ...snapshot(fetchedAt), fields });
  const files = { "/data/catalog.json": copy("built in", "OWNER", "ROCKET") };
  serve({ ...files, "/api/catalog": copy("live", "OWNER") });
  expect((await loadCatalog("/")).fetchedAt).toBe("built in");
  serve({ ...files, "/api/catalog": copy("live", "OWNER", "ROCKET") });
  expect((await loadCatalog("/")).fetchedAt).toBe("live");
});
