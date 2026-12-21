import { Quaternion, Vector3 } from "three";
import type { Line2 } from "three/addons/lines/Line2.js";
import type { Aim } from "../deepspace/schedule";
import { createFadingLine } from "../deepspace/createBeam";

/** In Earth radii. The target is far beyond, so this only shows which way it is. */
const LENGTH = 0.6;
/** Chandra goes far out, and the view with it, so there it's longer. */
const SHARE_OF_HEIGHT = 0.25;
const FORWARD = new Vector3(0, 0, 1);

export interface Sight {
  object: Line2;
  /** Draw it from here, or not at all. From close by it's shorter, so that it stays in view. */
  update: (from: Vector3 | undefined, aim: Aim | undefined, distance: number) => void;
  dispose: () => void;
}

/** Whether the Earth, a ball with a radius of 1, is in the way when looking from here. */
export function isBlocked(from: Vector3, direction: Vector3): boolean {
  const along = -from.dot(direction);
  return along > 0 && from.lengthSq() - along ** 2 < 1;
}

/** A line from a telescope orbiting Earth towards what it's looking at. */
export function createSight(): Sight {
  const object = createFadingLine("#ffc98a", 2);
  object.visible = false;
  const turn = new Quaternion();
  return {
    object,
    update: (from, aim, distance) => {
      object.visible = from !== undefined && aim !== undefined;
      if (!from || !aim) return;
      object.position.copy(from);
      object.quaternion.copy(turn.setFromUnitVectors(FORWARD, aim.direction));
      const length = Math.max(LENGTH, from.length() * SHARE_OF_HEIGHT);
      object.scale.setScalar(Math.min(length, distance * 0.35));
      const isLooking = aim.steady && !isBlocked(from, aim.direction);
      object.material.opacity = isLooking ? 1 : 0.35;
    },
    dispose: () => {
      object.geometry.dispose();
      object.material.dispose();
    },
  };
}
