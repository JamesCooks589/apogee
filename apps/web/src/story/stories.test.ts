import { describe, expect, it } from "vitest";
import { storyAddress, storyPages } from "./stories";

describe("story pages", () => {
  it("gives each story an address of its own", () => {
    const slugs = storyPages.map(({ page }) => page.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z-]+$/);
  });

  it("finds a story by catalogue number or slug", () => {
    expect(storyAddress(20580)).toBe("story/hubble");
    expect(storyAddress(39084)).toBe("story/landsat");
    expect(storyAddress(49260)).toBe("story/landsat");
    expect(storyAddress("webb")).toBe("story/webb");
  });

  it("has none for anything without a story", () => {
    expect(storyAddress(12345)).toBeUndefined();
    expect(storyAddress("roman")).toBeUndefined();
  });
});
