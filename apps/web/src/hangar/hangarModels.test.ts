import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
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

  it("says something about every one", () => {
    for (const model of hangar) {
      for (const field of [model.name, model.purpose, model.text, model.size, model.credit.by]) {
        expect(field.length).toBeGreaterThan(2);
      }
    }
  });
});
