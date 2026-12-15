import { Group } from "three";
import { expect, it } from "vitest";
import file from "../../public/data/deep-space.json";
import type { Moon } from "./createMoon";
import { createDeepSpace } from "./createDeepSpace";
import { MOON } from "./positions";

it("names everything once, including the Moon, which can be selected but isn't a spacecraft", () => {
  const moon = { object: new Group() } as Moon;
  const ids = createDeepSpace(file, moon).landmarks.map(({ id }) => id);
  expect(ids).toContain(MOON);
  expect(new Set(ids).size).toBe(ids.length);
});
