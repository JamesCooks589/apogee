import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { models } from "../satellites/models";
import { hangar, places, visitorsIn, withoutModelIn } from "./hangarModels";

const inPublic = (path: string) => existsSync(new URL(`../../public/${path}`, import.meta.url));

describe("the hangar", () => {
  it("gives each model an address of its own", () => {
    const slugs = hangar.map(({ slug }) => slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9-]+$/);
  });

  it("has the file and the picture for every model", () => {
    for (const { file, slug } of hangar) {
      expect(inPublic(file), file).toBe(true);
      // Made by pnpm hangar-thumbs.
      expect(inPublic(`models/thumbs/${slug}.webp`), slug).toBe(true);
    }
  });

  it("names every satellite that shares a model, so the fleet list can show it", () => {
    const users = new Map<string, number>();
    for (const { file } of Object.values(models)) users.set(file, (users.get(file) ?? 0) + 1);
    for (const [noradId, { file, name }] of Object.entries(models)) {
      if (users.get(file)! > 1) expect(name, noradId).toBeTruthy();
    }
    const mms = hangar.find(({ slug }) => slug === "mms");
    expect(mms?.fleet?.map(({ target }) => target)).toEqual([40482, 40483, 40484, 40485]);
    const themis = hangar.find(({ slug }) => slug === "themis");
    expect(themis?.fleet?.map(({ target }) => target)).toContain("artemis-p1");
  });

  it("files each model once, where it is, and points to shared ones from elsewhere", () => {
    for (const { place } of places) {
      const here = hangar.filter(({ where }) => where === place);
      expect(here.length + visitorsIn(place).length, place).toBeGreaterThan(0);
    }
    expect(hangar.find(({ slug }) => slug === "tess")?.where).toBe("earth");
    expect(hangar.find(({ slug }) => slug === "themis")?.where).toBe("earth");
    const atMoon = visitorsIn("moon");
    expect(atMoon.map(({ model }) => model.slug)).toEqual(["themis"]);
    expect(atMoon[0]!.names).toEqual(["ARTEMIS-P1", "ARTEMIS-P2"]);
    expect(visitorsIn("earth")).toEqual([]);
  });

  it("names what's out there with no model yet, but not the Moon itself", () => {
    const atMoon = withoutModelIn("moon").map(({ slug }) => slug);
    expect(atMoon).toContain("danuri");
    expect(atMoon).not.toContain("moon");
    expect(atMoon).not.toContain("lro");
    expect(withoutModelIn("l2").map(({ slug }) => slug)).toContain("euclid");
  });

  it("says why every shared model really is each of them", () => {
    for (const model of hangar) if (model.fleet) expect(model.alike, model.slug).toBeTruthy();
  });

  it("labels the fleets' simple shapes as basic, and links to one of the fleet", () => {
    const starlink = hangar.find(({ slug }) => slug === "starlink-v2-mini");
    expect(starlink?.basic).toBe(true);
    expect(starlink?.fleetSlug).toBe("starlink-v2-mini");
    expect(starlink?.credit.by).toMatch(/SpaceX/);
    expect(starlink?.owner).toBe("SpaceX");
    const oneweb = hangar.find(({ slug }) => slug === "oneweb");
    expect(oneweb?.basic).toBe(true);
    expect(oneweb?.owner).toBe("Eutelsat OneWeb");
    expect(oneweb?.sizes).toMatch(/reported/);
    // Tiangong is one station, not a fleet, but its shape is basic too.
    const tiangong = hangar.find(({ slug }) => slug === "tiangong");
    expect(tiangong?.basic).toBe(true);
    expect(tiangong?.fleetSlug).toBeUndefined();
    expect(tiangong?.owner).toMatch(/China/);
  });

  it("says something about every one", () => {
    for (const model of hangar) {
      for (const field of [model.name, model.purpose, model.text, model.size, model.credit.by]) {
        expect(field.length).toBeGreaterThan(2);
      }
    }
  });
});
