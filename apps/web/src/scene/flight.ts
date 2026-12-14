import { MathUtils, Spherical, Vector3 } from "three";

/** How far to the side of a satellite's orbit to look from, so the orbit is a loop, not a line. */
const SIDE_ANGLE = MathUtils.degToRad(30);

/** How far from the middle of the view the satellite may be, out of 1. */
const SPREAD = 0.7;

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

  const needed =
    position.length() * (Math.cos(SIDE_ANGLE) + Math.sin(SIDE_ANGLE) / (SPREAD * halfView));
  const viewpoint = new Spherical().setFromVector3(direction).makeSafe();
  viewpoint.radius = Math.max(closest, needed);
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
