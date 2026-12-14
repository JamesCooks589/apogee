import { propagate, type SatRec } from "satellite.js";

/** The scene measures distance in Earth radii. */
export const EARTH_RADIUS_KM = 6378.137;

/**
 * Exact positions are worked out once per this many simulated seconds and the GPU curves between
 * them. Using velocity as well as position keeps every satellite within about 10 m of its true path.
 */
export const KEYFRAME_SECONDS = 60;

/** x, y, z, then velocity x, y, z. */
export const KEYFRAME_STRIDE = 6;

/**
 * Position and velocity of every satellite at one moment, in the scene's axes: north is +Y and the
 * March equinox is +X. Velocity is per keyframe, not per second. A satellite whose orbit can't be
 * worked out, usually because it has re-entered, is left as zeros.
 */
export function computeKeyframe(satellites: SatRec[], time: number): Float32Array<ArrayBuffer> {
  const keyframe = new Float32Array(satellites.length * KEYFRAME_STRIDE);
  const date = new Date(time);
  const speed = KEYFRAME_SECONDS / EARTH_RADIUS_KM;

  satellites.forEach((satellite, index) => {
    const state = propagate(satellite, date);
    if (!state) return;
    const { position, velocity } = state;
    const offset = index * KEYFRAME_STRIDE;
    keyframe[offset] = position.x / EARTH_RADIUS_KM;
    keyframe[offset + 1] = position.z / EARTH_RADIUS_KM;
    keyframe[offset + 2] = -position.y / EARTH_RADIUS_KM;
    keyframe[offset + 3] = velocity.x * speed;
    keyframe[offset + 4] = velocity.z * speed;
    keyframe[offset + 5] = -velocity.y * speed;
  });
  return keyframe;
}
