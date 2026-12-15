import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";

export interface OrbitLine {
  object: Line2;
  /** Draw a path through these x, y, z points, or nothing. */
  show: (points: Float32Array | undefined) => void;
  setOpacity: (opacity: number) => void;
  dispose: () => void;
}

const STRENGTH = 0.85;

/** The selected satellite's orbit. WebGL's own lines are always one pixel thin, so this isn't one. */
export function createOrbitLine(): OrbitLine {
  const material = new LineMaterial({
    color: "#ff6a2b",
    linewidth: 1.5,
    transparent: true,
    opacity: STRENGTH,
    depthWrite: false,
  });
  const object = new Line2(new LineGeometry(), material);
  object.frustumCulled = false;
  object.visible = false;

  return {
    object,
    show: (points) => {
      object.visible = points !== undefined && points.length >= 6;
      if (!points || !object.visible) return;
      object.geometry.dispose();
      object.geometry = new LineGeometry();
      object.geometry.setPositions(points);
    },
    setOpacity: (opacity) => {
      material.opacity = STRENGTH * opacity;
    },
    dispose: () => {
      object.geometry.dispose();
      material.dispose();
    },
  };
}
