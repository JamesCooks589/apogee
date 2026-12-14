import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  InterleavedBuffer,
  InterleavedBufferAttribute,
  Points,
  ShaderMaterial,
} from "three";
import { KEYFRAME_SECONDS, KEYFRAME_STRIDE } from "./keyframe";
import { orbitTypes } from "./orbitTypes";
import type { KeyframeRequest, WorkerMessage } from "./worker";

export interface SatelliteInfo {
  count: number;
  /** How many satellites have each orbit type, in the order of orbitTypes. */
  orbitCounts: number[];
  fetchedAt: string;
}

export interface Satellites {
  points: Points;
  /** Resolves once the first positions are in. Rejects if the data can't be loaded. */
  ready: Promise<SatelliteInfo>;
  /** Move every satellite to where it is at this time, in milliseconds since 1970. */
  update: (time: number) => void;
  setOpacity: (opacity: number) => void;
  /** Colour satellites by orbit type, or return them to grey. */
  setColored: (colored: boolean) => void;
  setPixelRatio: (pixelRatio: number) => void;
  dispose: () => void;
}

const vertexShader = /* glsl */ `
  attribute vec3 velocity;
  attribute vec3 nextPosition;
  attribute vec3 nextVelocity;
  attribute float orbit;
  uniform float progress;
  uniform float pixelRatio;
  uniform vec3 grey;
  uniform vec3 orbitColors[4];
  uniform float colored;
  varying float strength;
  varying vec3 color;

  void main() {
    color = mix(grey, orbitColors[int(orbit + 0.5)], colored);

    // Zeros mean the orbit couldn't be worked out: put the point outside the view.
    if (dot(position, position) < 0.5 || dot(nextPosition, nextPosition) < 0.5) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      strength = 0.0;
      return;
    }

    // Cubic Hermite curve through both keyframes, matching their velocities.
    float t = progress;
    float t2 = t * t;
    float t3 = t2 * t;
    vec3 current = (2.0 * t3 - 3.0 * t2 + 1.0) * position
      + (t3 - 2.0 * t2 + t) * velocity
      + (3.0 * t2 - 2.0 * t3) * nextPosition
      + (t3 - t2) * nextVelocity;

    vec4 viewPosition = modelViewMatrix * vec4(current, 1.0);
    gl_Position = projectionMatrix * viewPosition;

    // From far away the low orbits crowd together, so they fade to keep Earth visible.
    float far = smoothstep(5.0, 18.0, -viewPosition.z);
    float low = 1.0 - smoothstep(1.4, 2.5, length(current));
    strength = 1.0 - 0.75 * far * low;
    // The few high satellites need bigger dots for their colour to show.
    float emphasis = 1.0 + 0.7 * colored * step(0.5, orbit);
    gl_PointSize = clamp(5.0 / -viewPosition.z, 1.7, 5.0) * emphasis * pixelRatio;
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 color;
  uniform float opacity;
  varying float strength;

  void main() {
    float edge = length(gl_PointCoord - 0.5) * 2.0;
    float alpha = opacity * strength * (1.0 - smoothstep(0.55, 1.0, edge));
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

/** Every satellite as one point cloud, with the orbit maths done in a worker. */
export function createSatellites(): Satellites {
  const geometry = new BufferGeometry();
  geometry.setDrawRange(0, 0);

  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    uniforms: {
      progress: { value: 0 },
      pixelRatio: { value: 1 },
      opacity: { value: 1 },
      grey: { value: new Color("#c3c8cc") },
      orbitColors: { value: orbitTypes.map(({ color }) => new Color(color)) },
      colored: { value: 0 },
    },
  });

  const points = new Points(geometry, material);
  points.frustumCulled = false;
  points.visible = false;

  const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
  const request = (index: number) => worker.postMessage({ index } satisfies KeyframeRequest);

  // Current keyframe, the one after it, and one in reserve. Their GPU buffers are reused in turn.
  const slots: { index: number; buffer: InterleavedBuffer }[] = [];
  const requested = new Set<number>();
  let info: SatelliteInfo | undefined;
  let shown = -1;
  let coloredTarget = 0;
  let lastUpdate = performance.now();
  let wanted = Math.floor(Date.now() / (KEYFRAME_SECONDS * 1000));

  const isWanted = (index: number) => index >= wanted && index <= wanted + 2;
  const find = (index: number) => slots.find((slot) => slot.index === index)?.buffer;

  const requestMissing = () => {
    for (const index of requested) if (!isWanted(index)) requested.delete(index);
    for (let index = wanted; index <= wanted + 2; index++) {
      if (requested.has(index) || find(index)) continue;
      requested.add(index);
      request(index);
    }
  };

  const store = (index: number, data: Float32Array<ArrayBuffer>) => {
    requested.delete(index);
    if (!isWanted(index)) return;
    // Never overwrite the pair on screen, even if time has moved past it.
    const spare = slots.find(
      (slot) => !isWanted(slot.index) && slot.index !== shown && slot.index !== shown + 1,
    );
    if (spare) {
      spare.index = index;
      spare.buffer.set(data);
      spare.buffer.needsUpdate = true;
    } else {
      const buffer = new InterleavedBuffer(data, KEYFRAME_STRIDE);
      buffer.setUsage(DynamicDrawUsage);
      slots.push({ index, buffer });
    }
  };

  const show = (index: number, from: InterleavedBuffer, to: InterleavedBuffer) => {
    shown = index;
    geometry.setAttribute("position", new InterleavedBufferAttribute(from, 3, 0));
    geometry.setAttribute("velocity", new InterleavedBufferAttribute(from, 3, 3));
    geometry.setAttribute("nextPosition", new InterleavedBufferAttribute(to, 3, 0));
    geometry.setAttribute("nextVelocity", new InterleavedBufferAttribute(to, 3, 3));
    geometry.setDrawRange(0, from.count);
    points.visible = true;
  };

  const update = (time: number) => {
    const now = performance.now();
    const fade = 1 - Math.exp(-(now - lastUpdate) / 120);
    lastUpdate = now;
    material.uniforms.colored!.value += (coloredTarget - material.uniforms.colored!.value) * fade;

    const exact = time / (KEYFRAME_SECONDS * 1000);
    wanted = Math.floor(exact);
    if (wanted !== shown) {
      const from = find(wanted);
      const to = find(wanted + 1);
      if (from && to) show(wanted, from, to);
    }
    requestMissing();
    // If the worker falls behind, satellites wait at the end of their last known stretch.
    material.uniforms.progress!.value = Math.min(1, Math.max(0, exact - shown));
  };

  const ready = new Promise<SatelliteInfo>((resolve, reject) => {
    worker.addEventListener("message", ({ data }: MessageEvent<WorkerMessage>) => {
      if (data.type === "loaded") {
        const { orbits, fetchedAt } = data;
        geometry.setAttribute("orbit", new BufferAttribute(orbits, 1));
        const orbitCounts = orbitTypes.map(
          (_, type) => orbits.filter((orbit) => orbit === type).length,
        );
        info = { count: orbits.length, orbitCounts, fetchedAt };
      }
      if (data.type === "failed") reject(new Error(data.reason));
      if (data.type === "keyframe") {
        store(data.index, data.data);
        if (info && slots.length >= 2) resolve(info);
      }
    });
    worker.addEventListener("error", (event) => reject(new Error(event.message)));
  });

  requestMissing();

  return {
    points,
    ready,
    update,
    setOpacity: (opacity) => {
      material.uniforms.opacity!.value = opacity;
    },
    setColored: (colored) => {
      coloredTarget = colored ? 1 : 0;
    },
    setPixelRatio: (pixelRatio) => {
      material.uniforms.pixelRatio!.value = pixelRatio;
    },
    dispose: () => {
      worker.terminate();
      geometry.dispose();
      material.dispose();
    },
  };
}
