import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { models } from "../satellites/models";
import { hangar } from "./hangarModels";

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

  it("says something about every one", () => {
    for (const model of hangar) {
      for (const field of [model.name, model.purpose, model.text, model.size, model.credit.by]) {
        expect(field.length).toBeGreaterThan(2);
      }
    }
  });
});
