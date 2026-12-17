import { expect, it } from "vitest";
import { project, SIZE } from "./project";
import { dayOf, describePass, waitFor } from "./words";

const at = (text: string) => new Date(text).getTime();
const now = at("2026-12-16T21:00:00");

it("names days by the visitor's calendar", () => {
  expect(dayOf(at("2026-12-16T23:50:00"), now)).toBe("Today");
  expect(dayOf(at("2026-12-17T04:10:00"), now)).toBe("Tomorrow");
  expect(dayOf(at("2026-12-24T20:58:00"), now)).toBe("Thu 24 Dec");
});

it("says how long to wait", () => {
  expect(waitFor(now - 1, now)).toBe("now");
  expect(waitFor(now + 20_000, now)).toBe("in 1 min");
  expect(waitFor(now + 59.8 * 60_000, now)).toBe("in 1 h");
  expect(waitFor(now + 23.9 * 3_600_000, now)).toBe("in 1 day");
  expect(waitFor(now + 190 * 3_600_000, now)).toBe("in 8 days");
});

it("describes a pass", () => {
  const start = { time: 0, azimuth: 205, elevation: 10 };
  const highest = { time: 145_000, azimuth: 167, elevation: 32.8 };
  const pass = { satellite: 0, start, highest, end: highest, fades: true, path: [] };
  expect(describePass(pass)).toBe(
    "Look south-west, low. It climbs to 33°, a third of the way up, and fades into Earth’s shadow in the south after 2 minutes.",
  );
  const sinking = { ...pass, start: highest, end: { ...start, time: 205_000 }, fades: false };
  expect(describePass(sinking)).toBe(
    "Look south, a third of the way up. It sinks out of sight in the south-west after 1 minute.",
  );
});

it("draws the sky with north at the top and east on the left", () => {
  const middle = SIZE / 2;
  expect(project({ azimuth: 10, elevation: 90 })).toEqual([middle, middle]);
  expect(project({ azimuth: 0, elevation: 0 })[1]).toBeLessThan(middle / 2);
  expect(project({ azimuth: 90, elevation: 0 })[0]).toBeLessThan(middle / 2);
});
