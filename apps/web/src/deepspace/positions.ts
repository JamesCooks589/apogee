import { Matrix4, Vector3 } from "three";
import { EARTH_RADIUS_KM } from "../satellites/keyframe";
import { sunDirection } from "../scene/sky";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** The Moon, or a spacecraft too far out to orbit Earth. */
export interface Body {
  /** Its number in JPL's Horizons system. */
  id: number;
  name: string;
  /** The day of the first position. */
  start: string;
  /** Hours between positions, if not 24. */
  step?: number;
  /** Position in km and velocity in km a day, from Earth's centre, from midnight on. */
  states: number[][];
}

/** Time between positions. */
const stepOf = (body: Body) => (body.step ?? 24) * HOUR;

/** The time of the last position. */
export const lastOf = (body: Body) =>
  Date.parse(body.start) + (body.states.length - 1) * stepOf(body);

/** As written by server/horizons.ts. */
export interface DeepSpaceFile {
  fetchedAt: string;
  bodies: Body[];
}

export const MOON = 301;

/**
 * L2 is about this far from Earth, on the side away from the Sun. L1 is the same on the other side.
 * In Earth radii.
 */
export const L_DISTANCE = 1_500_000 / EARTH_RADIUS_KM;

/**
 * Where a body is, in the scene's axes and Earth radii, on a smooth curve between its positions.
 * Returns false if the time is outside the ones we have.
 */
export function bodyAt(body: Body, time: number, target: Vector3): boolean {
  const step = stepOf(body);
  const steps = (time - Date.parse(body.start)) / step;
  const index = Math.min(Math.floor(steps), body.states.length - 2);
  const from = body.states[index];
  const to = body.states[index + 1];
  const t = steps - index;
  if (!from || !to || t > 1) return false;
  // Velocities are a day's worth, so a step's worth is a share of that.
  const days = step / DAY;
  const t2 = t * t;
  const t3 = t2 * t;
  const [x, y, z] = [0, 1, 2].map(
    (axis) =>
      ((2 * t3 - 3 * t2 + 1) * from[axis]! +
        (t3 - 2 * t2 + t) * from[axis + 3]! * days +
        (3 * t2 - 2 * t3) * to[axis]! +
        (t3 - t2) * to[axis + 3]! * days) /
      EARTH_RADIUS_KM,
  );
  target.set(x!, z!, -y!);
  return true;
}

/** Which way is up from the plane Earth goes round the Sun in. It's tilted by 23.4°. */
const north = new Vector3(0, Math.cos(0.40909), Math.sin(0.40909));

/**
 * Axes that turn once a year to stay lined up with the Sun: x points away from it, towards L2, and
 * y is up from the plane of Earth's orbit. Seen this way, the telescopes go round L2 in loops.
 */
export function sunAxes(time: number, target: Matrix4): Matrix4 {
  const away = sunDirection(time).negate();
  const up = north.clone().addScaledVector(away, -north.dot(away)).normalize();
  return target.makeBasis(away, up, away.clone().cross(up));
}

/**
 * Once round Earth, as x, y, z points in the scene's axes: about half of it on either side of a time.
 * No two times round are quite the same, so the ends are bent to meet, on the far side from the body.
 */
export function ringOf(body: Body, time: number, period: number): Float32Array {
  const last = lastOf(body);
  // Close to the last position there is, more of it is from before.
  const end = Math.min(time + period / 2, last);
  const points = trace(body, end - period, end, () => undefined);
  const final = points.length - 3;
  const now = 1 - (end - time) / period;
  const gap = [0, 1, 2].map((axis) => points[final + axis]! - points[axis]!);
  for (let i = 0; i < points.length; i += 3) {
    const share = i / final;
    const bend =
      share > now ? (now - 1) * ((share - now) / (1 - now)) ** 2 : now * ((now - share) / now) ** 2;
    for (const axis of [0, 1, 2]) points[i + axis]! += bend * gap[axis]!;
  }
  return points;
}

/** Its path as seen from axes that turn with the Sun, from sunAxes. */
export function loopOf(body: Body, from: number, to: number): Float32Array {
  const axes = new Matrix4();
  return trace(body, from, to, (point, time) => {
    // Turning the other way is the same as undoing it, for a matrix that only turns.
    point.applyMatrix4(sunAxes(time, axes).transpose());
  });
}

/** Enough to look like a curve from any distance. */
const PATH_POINTS = 240;

function trace(
  body: Body,
  from: number,
  to: number,
  adjust: (point: Vector3, time: number) => void,
): Float32Array {
  // A spacecraft's path can't go back further than its launch.
  const first = Date.parse(body.start);
  const end = Math.max(first, Math.min(to, lastOf(body)));
  const points = new Float32Array(PATH_POINTS * 3);
  const point = new Vector3();
  for (let i = 0; i < PATH_POINTS; i++) {
    const time = from + ((end - from) * i) / (PATH_POINTS - 1);
    if (!bodyAt(body, time, point)) return new Float32Array();
    adjust(point, time);
    point.toArray(points, i * 3);
  }
  return points;
}
