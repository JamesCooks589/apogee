import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createClock, isWithinReach, REACH } from "./clock";

const start = Date.parse("2026-12-14T17:00:00Z");
const newYear = Date.parse("2027-01-01T00:00:00Z");

beforeEach(() => {
  vi.useFakeTimers({ now: start });
});
afterEach(() => {
  vi.useRealTimers();
});

it("follows the real time", () => {
  const clock = createClock();
  vi.advanceTimersByTime(5000);
  expect(clock.now()).toBe(start + 5000);
  expect(clock.isLive()).toBe(true);
});

it("changes speed without jumping", () => {
  const clock = createClock();
  vi.advanceTimersByTime(1000);
  clock.setRate(100);
  expect(clock.now()).toBe(start + 1000);
  vi.advanceTimersByTime(1000);
  expect(clock.now()).toBe(start + 101_000);
  clock.setRate(0);
  vi.advanceTimersByTime(9000);
  expect(clock.now()).toBe(start + 101_000);
  expect(clock.isLive()).toBe(false);
});

it("jumps to a date and comes back", () => {
  const clock = createClock();
  clock.setRate(10);
  clock.jumpTo(newYear);
  vi.advanceTimersByTime(1000);
  expect(clock.now()).toBe(newYear + 10_000);
  clock.backToNow();
  expect(clock.now()).toBe(start + 1000);
  expect(clock.isLive()).toBe(true);
});

it("can start paused at a date", () => {
  const clock = createClock(newYear);
  vi.advanceTimersByTime(60_000);
  expect(clock.now()).toBe(newYear);
  expect(clock.rate()).toBe(0);
});

it("stops at the edge of what can be predicted", () => {
  const clock = createClock();
  clock.setRate(100);
  vi.advanceTimersByTime(REACH);
  expect(clock.now()).toBe(Date.now() + REACH);
  expect(isWithinReach(newYear)).toBe(true);
  expect(isWithinReach(Date.parse("2028-01-01T00:00:00Z"))).toBe(false);
});
