import { readFileSync } from "node:fs";
import { eciToGeodetic, gstime, propagate } from "satellite.js";
import { describe, expect, it } from "vitest";
import { computeKeyframe, KEYFRAME_SECONDS } from "./keyframe";
import { orbitFacts } from "./orbitFacts";
import { toSatrec, type Snapshot } from "./snapshot";
import { telemetryAt } from "./telemetry";

const snapshot = JSON.parse(
  readFileSync(new URL("../../public/data/satellites.json", import.meta.url), "utf8"),
) as Snapshot;
const start = Date.parse(snapshot.fetchedAt);
const row = (noradId: number) => snapshot.satellites.find((satellite) => satellite[0] === noradId)!;
const ISS = 25544;
const HUBBLE = 20580;

describe("live readings", () => {
  it.each([ISS, HUBBLE])("match satellite.js between keyframes for %i", (noradId) => {
    const satellite = toSatrec(row(noradId));
    const from = computeKeyframe([satellite], start);
    const to = computeKeyframe([satellite], start + KEYFRAME_SECONDS * 1000);
    const time = start + KEYFRAME_SECONDS * 300;
    const reading = telemetryAt({ from, to, progress: 0.3 }, 0, time)!;

    const { position, velocity } = propagate(satellite, new Date(time))!;
    const exact = eciToGeodetic(position, gstime(new Date(time)));
    expect(reading.height).toBeCloseTo(exact.height, 1);
    expect(reading.latitude).toBeCloseTo((exact.latitude * 180) / Math.PI, 2);
    expect(reading.longitude).toBeCloseTo((exact.longitude * 180) / Math.PI, 2);
    expect(reading.speed / 3600).toBeCloseTo(Math.hypot(velocity.x, velocity.y, velocity.z), 2);
  });
});

describe("orbit shape", () => {
  // CelesTrak's own figures for the same day, from its satellite catalogue.
  it.each([
    [ISS, 92.91, 422, 412],
    [HUBBLE, 93.96, 469, 467],
  ])("agrees with CelesTrak for %i", (noradId, period, apogee, perigee) => {
    const facts = orbitFacts(row(noradId)[4], row(noradId)[5]);
    expect(Math.abs(facts.period - period)).toBeLessThan(0.02);
    expect(Math.abs(facts.apogee - apogee)).toBeLessThan(2);
    expect(Math.abs(facts.perigee - perigee)).toBeLessThan(2);
  });
});
