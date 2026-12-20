import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { referenceOf, type PictureFile } from "./pictures";

const file = JSON.parse(
  readFileSync(new URL("../../public/pictures/pictures.json", import.meta.url), "utf8"),
) as PictureFile;

it("links a satellite to its own article", () => {
  const { title, article, picture } = referenceOf(file, 20580, "HST");
  expect(title).toBe("Hubble Space Telescope");
  expect(article).toBe("https://en.wikipedia.org/wiki/Hubble_Space_Telescope");
  expect(picture?.id).toBe("hubble");
});

it("links the rest to their family's article", () => {
  expect(referenceOf(file, 1, "STARLINK-1008").title).toBe("Starlink");
  expect(referenceOf(file, 1, "TIANQI-3").title).toBe("Tian Qi");
});

it("links nothing when it doesn't know one", () => {
  expect(referenceOf(file, 1, "TIANQIN 1 (CAS-6)").article).toBeUndefined();
});

it("only uses pictures that are listed", () => {
  for (const id of Object.values(file.of)) expect(file.pictures).toHaveProperty(id);
});
