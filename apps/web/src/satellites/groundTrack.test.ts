import { readFileSync } from "node:fs";
import { eciToGeodetic, gstime, propagate } from "satellite.js";
import { expect, it } from "vitest";
import { computeGroundTrack, TRACK_MARGIN, trackSpan } from "./groundTrack";
import { toSatrec, type Snapshot } from "./snapshot";

const snapshot = JSON.parse(
  readFileSync(new URL("../../public/data/satellites.json", import.meta.url), "utf8"),
) as Snapshot;
const time = Date.parse(snapshot.fetchedAt);
const satrec = (noradId: number) => toSatrec(snapshot.satellites.find((r) => r[0] === noradId)!);
const degrees = (radians: number) => (radians * 180) / Math.PI;

/** Latitude and longitude of the point this share of the way through the span. */
function placeAt(track: Float32Array, share: number) {
  const last = track.length / 3 - 1;
  const i = Math.round(((share + TRACK_MARGIN) / (1 + 2 * TRACK_MARGIN)) * last) * 3;
  return {
    latitude: degrees(Math.asin(track[i + 1]!)),
    longitude: degrees(Math.atan2(-track[i + 2]!, track[i]!)),
  };
}

// The ISS, Hubble and Chandra, whose orbit takes longer than a day.
it.each([25544, 20580, 25867])("passes over the same places as %i", (noradId) => {
  const satellite = satrec(noradId);
  const track = computeGroundTrack(satellite, time);
  for (const share of [0, 0.25, 0.5, 1]) {
    const date = new Date(time + share * trackSpan(satellite));
    const exact = eciToGeodetic(propagate(satellite, date)!.position, gstime(date));
    const place = placeAt(track, share);
    expect(place.latitude).toBeCloseTo(degrees(exact.latitude), 3);
    expect(place.longitude).toBeCloseTo(degrees(exact.longitude), 3);
  }
});

it("moves west by how far Earth turns in one orbit", () => {
  const satellite = satrec(25544);
  const track = computeGroundTrack(satellite, time);
  const west = placeAt(track, 0).longitude - placeAt(track, 1).longitude;
  // 360 degrees a day for 93 minutes, plus a little because the orbit itself turns.
  expect((west + 360) % 360).toBeGreaterThan(22.5);
  expect((west + 360) % 360).toBeLessThan(24.5);
});

it("shows at most a day", () => {
  expect(trackSpan(satrec(25867))).toBe(24 * 60 * 60 * 1000);
  expect(trackSpan(satrec(25544)) / 60_000).toBeCloseTo(93, 0);
});
