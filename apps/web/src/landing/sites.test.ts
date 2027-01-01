import { describe, expect, it } from "vitest";
import { placeOf, siteBySlug, siteDirection, sites } from "./sites";

describe("landing sites", () => {
  it("has each one once, oldest first, with a real date and place", () => {
    expect(new Set(sites.map(({ slug }) => slug)).size).toBe(sites.length);
    const dates = sites.map(({ landed }) => Date.parse(`${landed}T00:00:00Z`));
    for (const date of dates) expect(Number.isNaN(date)).toBe(false);
    expect(dates).toEqual(dates.toSorted((a, b) => a - b));
    for (const { slug, lat, lon, text, place } of sites) {
      expect(Math.abs(lat), slug).toBeLessThanOrEqual(90);
      expect(Math.abs(lon), slug).toBeLessThanOrEqual(180);
      expect(text.length, slug).toBeGreaterThan(20);
      expect(place.length, slug).toBeGreaterThan(2);
    }
  });

  it("lists every Apollo landing with a crew, and no other crews", () => {
    const crewed = sites.filter(({ crewed }) => crewed).map(({ name }) => name);
    expect(crewed).toEqual([
      "Apollo 11",
      "Apollo 12",
      "Apollo 14",
      "Apollo 15",
      "Apollo 16",
      "Apollo 17",
    ]);
  });

  it("points out through the right part of the Moon", () => {
    const middle = siteDirection({ ...siteBySlug("apollo-11")!, lat: 0, lon: 0 });
    expect(middle.x).toBeCloseTo(1);
    // East is towards -z, as the map is drawn round the sphere.
    const east = siteDirection({ ...siteBySlug("apollo-11")!, lat: 0, lon: 90 });
    expect(east.z).toBeCloseTo(-1);
    expect(siteDirection(siteBySlug("athena")!).y).toBeLessThan(-0.99);
    // The far side faces away.
    expect(siteDirection(siteBySlug("change-4")!).x).toBeLessThan(-0.6);
  });

  it("says where each one is in degrees", () => {
    expect(placeOf(siteBySlug("apollo-17")!)).toBe("20.19° N, 30.77° E");
    expect(placeOf(siteBySlug("apollo-12")!)).toBe("3.01° S, 23.42° W");
  });
});
