import { MathUtils, Spherical, Vector3 } from "three";
import { EARTH_RADIUS_KM, KEYFRAME_SECONDS } from "../satellites/keyframe";

/** How far to the side of a satellite's orbit to look from, so the orbit is a loop, not a line. */
const SIDE_ANGLE = MathUtils.degToRad(30);

/** How far from the middle of the view the satellite may be, out of 1. */
const SPREAD = 0.7;
/** The same for the rest of its orbit. */
const ORBIT_SPREAD = 0.92;

/** How strongly Earth pulls, in Earth radii and keyframes like everything else. */
const GRAVITY = (398_600.4418 * KEYFRAME_SECONDS ** 2) / EARTH_RADIUS_KM ** 3;

/** Points round the whole orbit of something at this position, or none if it isn't a loop. */
export function orbitAround(position: Vector3, velocity: Vector3, count = 48): Vector3[] {
  const spin = position.clone().cross(velocity);
  const size = spin.lengthSq() / GRAVITY;
  const up = position.clone().normalize();
  // Towards the lowest point, and as long as the orbit is stretched.
  const stretch = velocity.clone().cross(spin).divideScalar(GRAVITY).sub(up);
  const eccentricity = stretch.length();
  if (!(size > 0) || !(eccentricity < 1)) return [];
  const lowest = eccentricity > 1e-6 ? stretch.normalize() : up;
  const ahead = spin.normalize().cross(lowest);
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * 2 * Math.PI;
    const distance = size / (1 + eccentricity * Math.cos(angle));
    return new Vector3()
      .addScaledVector(lowest, distance * Math.cos(angle))
      .addScaledVector(ahead, distance * Math.sin(angle));
  });
}

/**
 * Where to put the camera to see both a satellite and its orbit, looking at Earth's centre.
 * halfView is the tangent of half the view angle, across whichever way is narrower. closest keeps
 * the whole Earth in view.
 */
export function viewpointFor(
  position: Vector3,
  velocity: Vector3,
  camera: Vector3,
  halfView: number,
  closest: number,
): Spherical {
  const up = position.clone().normalize();
  const side = position.clone().cross(velocity).normalize();
  // Take whichever side the camera is on already.
  if (side.dot(camera) < 0) side.negate();
  const direction = up
    .multiplyScalar(Math.cos(SIDE_ANGLE))
    .addScaledVector(side, Math.sin(SIDE_ANGLE));

  /** How far back this point needs the camera to be. */
  const needed = (point: Vector3, spread: number) => {
    const depth = point.dot(direction);
    const aside = Math.sqrt(Math.max(0, point.lengthSq() - depth * depth));
    return depth + aside / (spread * halfView);
  };
  const viewpoint = new Spherical().setFromVector3(direction).makeSafe();
  // A satellite near its lowest point can have an orbit that goes far beyond it.
  const orbit = orbitAround(position, velocity).map((point) => needed(point, ORBIT_SPREAD));
  viewpoint.radius = Math.max(closest, needed(position, SPREAD), ...orbit);
  return viewpoint;
}

/** Part of the way from one viewpoint to another, 0 to 1, going the short way round. */
export function between(from: Spherical, to: Spherical, progress: number): Spherical {
  const eased = progress * progress * (3 - 2 * progress);
  const turn = MathUtils.euclideanModulo(to.theta - from.theta + Math.PI, 2 * Math.PI) - Math.PI;
  return new Spherical(
    // By ratio, so zooming looks steady from far away and up close.
    from.radius * (to.radius / from.radius) ** eased,
    MathUtils.lerp(from.phi, to.phi, eased),
    from.theta + turn * eased,
  );
}
