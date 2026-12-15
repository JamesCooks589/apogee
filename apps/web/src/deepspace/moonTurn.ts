import { Matrix4, Vector3 } from "three";

const DAY = 24 * 60 * 60 * 1000;
const J2000 = Date.parse("2000-01-01T12:00:00Z");
const RADIANS = Math.PI / 180;

/**
 * Which way the Moon is turned: x points out through the middle of the side we see, and y through its
 * north pole. From the International Astronomical Union's 2009 report, without the terms smaller
 * than a fiftieth of a degree.
 */
export function moonAxes(time: number, target: Matrix4): Matrix4 {
  const days = (time - J2000) / DAY;
  const angle = (start: number, rate: number) => (start + rate * days) * RADIANS;
  const e1 = angle(125.045, -0.0529921);
  const e2 = angle(250.089, -0.1059842);
  const e3 = angle(260.008, 13.0120009);
  const e5 = angle(357.529, 0.9856003);

  const across = 269.9949 - 3.8787 * Math.sin(e1) - 0.1204 * Math.sin(e2) + 0.07 * Math.sin(e3);
  const up = 66.5392 + 1.5419 * Math.cos(e1) + 0.0239 * Math.cos(e2) - 0.0278 * Math.cos(e3);
  const turned =
    38.3213 +
    13.17635815 * days +
    3.561 * Math.sin(e1) +
    0.1208 * Math.sin(e2) -
    0.0642 * Math.sin(e3) +
    0.0252 * Math.sin(e5);

  const [ra, dec] = [across * RADIANS, up * RADIANS];
  const pole = new Vector3(
    Math.cos(dec) * Math.cos(ra),
    Math.sin(dec),
    -Math.cos(dec) * Math.sin(ra),
  );
  // Turns are counted from where the Moon's equator crosses Earth's.
  const crossing = new Vector3(-Math.sin(ra), 0, -Math.cos(ra));
  const middle = crossing.applyAxisAngle(pole, turned * RADIANS);
  return target.makeBasis(middle, pole, middle.clone().cross(pole));
}
