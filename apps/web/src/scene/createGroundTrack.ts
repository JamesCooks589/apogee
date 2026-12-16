import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Mesh,
  ShaderMaterial,
  Vector3,
  type Camera,
} from "three";
import { TRACK_MARGIN } from "../satellites/groundTrack";
import { earthRotation } from "./sky";

/** A track from computeGroundTrack. */
export interface Track {
  points: Float32Array;
  /** When it was worked out for, and how far ahead it goes, in milliseconds. */
  time: number;
  span: number;
}

export interface GroundTrack {
  object: Mesh;
  /** Draw this track, or nothing. */
  show: (track: Track | undefined) => void;
  update: (time: number, camera: Camera) => void;
  setOpacity: (opacity: number) => void;
  dispose: () => void;
}

const vertexShader = /* glsl */ `
  attribute vec3 side;
  attribute float edge;
  attribute float share;
  uniform float halfWidth;
  varying float across;
  varying float along;

  void main() {
    across = edge;
    along = share;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position + side * edge * halfWidth, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 color;
  uniform float now;
  uniform float opacity;
  varying float across;
  varying float along;

  void main() {
    // 0 below the satellite, 1 at the end of the span.
    float ahead = along - now;
    if (ahead < 0.0 || ahead > 1.0) discard;
    float soft = 1.0 - smoothstep(0.45, 1.0, abs(across));
    gl_FragColor = vec4(color, 0.6 * opacity * soft * pow(1.0 - ahead, 1.5));
    #include <colorspace_fragment>
  }
`;

/** A flat strip along the track, with two corners for each of its points. */
function createStrip(points: Float32Array): BufferGeometry {
  const count = points.length / 3;
  const positions = new Float32Array(count * 6);
  const sides = new Float32Array(count * 6);
  const edges = new Float32Array(count * 2);
  const shares = new Float32Array(count * 2);
  const indices: number[] = [];
  const point = new Vector3();
  const before = new Vector3();
  const side = new Vector3();

  for (let i = 0; i < count; i++) {
    point.fromArray(points, i * 3);
    before.fromArray(points, Math.max(0, i - 1) * 3);
    side.fromArray(points, Math.min(count - 1, i + 1) * 3);
    side.sub(before).cross(point).normalize();
    for (const corner of [0, 1]) {
      const at = i * 2 + corner;
      point.toArray(positions, at * 3);
      side.toArray(sides, at * 3);
      edges[at] = corner * 2 - 1;
      shares[at] = (i / (count - 1)) * (1 + 2 * TRACK_MARGIN) - TRACK_MARGIN;
    }
    const first = i * 2;
    if (i < count - 1) {
      indices.push(first, first + 1, first + 2, first + 2, first + 1, first + 3);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("side", new BufferAttribute(sides, 3));
  geometry.setAttribute("edge", new BufferAttribute(edges, 1));
  geometry.setAttribute("share", new BufferAttribute(shares, 1));
  geometry.setIndex(indices);
  return geometry;
}

/**
 * A pale band on the ground along the places the selected satellite is about to pass over. It looks
 * nothing like the orbit on purpose: for low satellites the two are so close that a second line
 * seems like a mistake.
 */
export function createGroundTrack(): GroundTrack {
  const uniforms = {
    color: { value: new Color("#e4e7e9") },
    halfWidth: { value: 0.01 },
    now: { value: 0 },
    opacity: { value: 1 },
  };
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
  });
  const object = new Mesh(new BufferGeometry(), material);
  object.frustumCulled = false;
  object.visible = false;
  let current: Track | undefined;

  return {
    object,
    show: (track) => {
      current = track && track.points.length > 0 ? track : undefined;
      object.visible = current !== undefined;
      if (!current) return;
      object.geometry.dispose();
      object.geometry = createStrip(current.points);
    },
    update: (time, camera) => {
      if (!current) return;
      const distance = camera.position.length();
      uniforms.now.value = (time - current.time) / current.span;
      // Wide enough to see from far away.
      uniforms.halfWidth.value = Math.max(0.011, distance * 0.0016);
      object.rotation.y = earthRotation(time);
      // Just off the ground. Depth gets coarser with distance, so from far away it needs more room.
      object.scale.setScalar(1.002 + distance * distance * 1.2e-5);
    },
    setOpacity: (opacity) => {
      uniforms.opacity.value = opacity;
    },
    dispose: () => {
      object.geometry.dispose();
      material.dispose();
    },
  };
}
