import { Color } from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";

/** A line that starts out hidden. Give it somewhere to go with setPoints. */
export function createLine(width: number): Line2 {
  const material = new LineMaterial({
    vertexColors: true,
    linewidth: width,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const line = new Line2(new LineGeometry(), material);
  line.frustumCulled = false;
  line.visible = false;
  return line;
}

export const LINE = new Color("#98a0a6");
export const SELECTED = new Color("#ff6a2b");
const SPACE = new Color("#090a0b");

/** Draws a path that fades into the background, down to some share of its strength. */
export function setPoints(line: Line2, points: Float32Array, end: number, start = LINE) {
  line.geometry.dispose();
  line.geometry = new LineGeometry();
  line.visible = points.length >= 6;
  if (!line.visible) return;
  line.geometry.setPositions(points);
  const count = points.length / 3;
  const colors = new Float32Array(points.length);
  const color = new Color();
  for (let i = 0; i < count; i++) {
    color.lerpColors(start, SPACE, (1 - end) * (i / (count - 1)) ** 1.5).toArray(colors, i * 3);
  }
  line.geometry.setColors(colors);
}
