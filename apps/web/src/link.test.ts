import { expect, it } from "vitest";
import {
  craftInLink,
  groupInLink,
  isCloseInLink,
  isOverInLink,
  isStoryInLink,
  linkTo,
  satelliteInLink,
  shareLink,
  siteInLink,
  timeInLink,
} from "./link";

const site = "https://apogee.example/";

it("reads the satellite from a link", () => {
  expect(satelliteInLink(`${site}?sat=25544`)).toBe(25544);
  expect(satelliteInLink(`${site}?speed=100&sat=100882`)).toBe(100882);
});

it.each(["", "?sat=", "?sat=iss", "?sat=-5", "?sat=1e3", "?sat=25544x", "?sat=12345678901"])(
  "ignores %s",
  (search) => {
    expect(satelliteInLink(site + search)).toBeUndefined();
  },
);

it("changes only the satellite in the address", () => {
  expect(linkTo(`${site}?speed=100`, 25544)).toBe(`${site}?speed=100&sat=25544`);
  expect(linkTo(`${site}?sat=25544&speed=100`, 20580)).toBe(`${site}?sat=20580&speed=100`);
  expect(linkTo(`${site}?sat=25544`, undefined)).toBe(site);
});

it("keeps the group in the address, but not in a shared link", () => {
  const link = linkTo(`${site}?show=weather`, 25544, "navigation");
  expect(link).toBe(`${site}?show=navigation&sat=25544`);
  expect(groupInLink(link)).toBe("navigation");
  expect(linkTo(link, undefined)).toBe(site);
  expect(shareLink(link, 25544)).toBe(`${site}?sat=25544`);
});

it("links to a moment, and reads it back", () => {
  const time = Date.parse("2027-01-01T12:30:15Z");
  const link = shareLink(site, 20580, time);
  expect(link).toBe(`${site}?sat=20580&at=2027-01-01T12:30:15Z`);
  expect(timeInLink(link)).toBe(time);
  expect(linkTo(link, 20580)).toBe(`${site}?sat=20580`);
});

it.each([
  "",
  "?at=",
  "?at=tomorrow",
  "?at=2027-01-01",
  "?at=2027-01-01T12:00",
  "?at=2027-13-01T00:00Z",
])("has no moment in %s", (search) => {
  expect(timeInLink(site + search)).toBeUndefined();
});

it("shares a clean link", () => {
  expect(shareLink(`${site}?speed=100&sat=1#x`, 25544)).toBe(`${site}?sat=25544`);
});

it("links to a spacecraft instead of a satellite", () => {
  const link = linkTo(`${site}?sat=25544&show=weather`, "webb", "weather");
  expect(link).toBe(`${site}?show=weather&craft=webb`);
  expect(craftInLink(link)).toBe("webb");
  expect(linkTo(link, 25544)).toBe(`${site}?sat=25544`);
  expect(linkTo(link, undefined)).toBe(site);
  expect(shareLink(link, "aditya-l1")).toBe(`${site}?craft=aditya-l1`);
});

it("links to a close look at a spacecraft", () => {
  const link = shareLink(site, "webb", undefined, "close");
  expect(link).toBe(`${site}?craft=webb&view=close`);
  expect(isCloseInLink(link)).toBe(true);
  expect(linkTo(link, "webb")).toBe(`${site}?craft=webb`);
  expect(isCloseInLink(`${site}?craft=webb`)).toBe(false);
});

it("links to what's over the visitor, without saying where that is", () => {
  const link = linkTo(site, undefined, undefined, "over");
  expect(link).toBe(`${site}?view=over`);
  expect(isOverInLink(link)).toBe(true);
  expect(isCloseInLink(link)).toBe(false);
  expect(linkTo(link, 25544)).toBe(`${site}?sat=25544`);
});

it("links to a satellite's story", () => {
  const link = shareLink(site, 20580, undefined, "story");
  expect(link).toBe(`${site}?view=story&sat=20580`);
  expect(isStoryInLink(link)).toBe(true);
  expect(isCloseInLink(link)).toBe(false);
  expect(linkTo(link, 20580)).toBe(`${site}?sat=20580`);
});

it("links to a landing site on the Moon, in place of a spacecraft", () => {
  expect(siteInLink(`${site}?site=apollo-11`)).toBe("apollo-11");
  expect(siteInLink(site)).toBeUndefined();
  expect(linkTo(`${site}?craft=moon`, "site:apollo-11")).toBe(`${site}?site=apollo-11`);
  expect(linkTo(`${site}?site=apollo-11`, "moon")).toBe(`${site}?craft=moon`);
});
