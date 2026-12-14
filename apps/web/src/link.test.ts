import { expect, it } from "vitest";
import { linkTo, satelliteInLink, shareLink } from "./link";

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

it("shares a clean link", () => {
  expect(shareLink(`${site}?speed=100&sat=1#x`, 25544)).toBe(`${site}?sat=25544`);
});
