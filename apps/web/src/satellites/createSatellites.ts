import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  InterleavedBuffer,
  InterleavedBufferAttribute,
  Points,
  ShaderMaterial,
  Vector3,
} from "three";
import { KEYFRAME_SECONDS, KEYFRAME_STRIDE } from "./keyframe";
import type { Pass } from "../over/passes";
import type { Place } from "../over/sky";
import type { Track } from "../scene/createGroundTrack";
import { orbitTypes } from "./orbitTypes";
import type { Moment } from "./pick";
import { createSearch, type SearchResult } from "./search";
import type { WorkerMessage, WorkerRequest } from "./worker";

export interface SatelliteInfo {
  count: number;
  /** How many satellites have each orbit type, in the order of orbitTypes. */
  orbitCounts: number[];
  fetchedAt: string;
  details: (satellite: number) => SatelliteDetails;
  /** The satellite with this catalogue number, if it's here. */
  find: (noradId: number) => number | undefined;
  search: (text: string, owners?: string[]) => SearchResult;
}

export interface SatelliteDetails {
  name: string;
  noradId: number;
  /** Orbits per day. */
  meanMotion: number;
  /** How stretched the orbit is. 0 is a circle. */
  eccentricity: number;
  /** Tilt to the equator, in degrees. */
  inclination: number;
  /** Index into orbitTypes. */
  orbit: number;
}

/** In kilometres above the ground. */
export interface HeightRange {
  satellite: number;
  lowest: number;
  highest: number;
}

export interface Satellites {
  points: Points;
  /** Resolves once the first positions are in. Rejects if the data can't be loaded. */
  ready: Promise<SatelliteInfo>;
  /** Move every satellite to where it is at this time, in milliseconds since 1970. */
  update: (time: number) => void;
  /** The keyframes on screen now, for working out where a satellite is drawn. */
  moment: () => Moment | undefined;
  /** Whether those cover this time. They briefly don't after moving to another date. */
  isCaughtUp: (time: number) => boolean;
  /** The least and greatest height of the satellite given to trackPath, once they're known. */
  heights: () => HeightRange | undefined;
  /** Keep drawing this satellite's orbit through onPath, or stop. */
  trackPath: (satellite: number | undefined) => void;
  /** When any of these can be seen from somewhere between two times, soonest first. */
  findPasses: (satellites: number[], place: Place, from: number, until: number) => Promise<Pass[]>;
  /** The whole orbits of these satellites around this time, as for trackPath. */
  findPaths: (satellites: number[], time: number) => Promise<Float32Array[]>;
  setOpacity: (opacity: number) => void;
  /** Hide the dots in one place by this much, from 0 to 1, for a model that takes their place. */
  hideAt: (place: Vector3, amount: number) => void;
  /** Show only satellites with a 1 here, or all of them. */
  setFilter: (shown: Uint8Array<ArrayBuffer> | undefined) => void;
  /** Which are showing, in the same form. */
  shown: () => Uint8Array | undefined;
  /** Colour satellites by orbit type, or return them to grey. */
  setColored: (colored: boolean) => void;
  setPixelRatio: (pixelRatio: number) => void;
  dispose: () => void;
}

/** In Earth radii, about 6 km. Anything docked to a station has an orbit of its own, a little off. */
export const HIDDEN_REACH = 0.001;

const vertexShader = /* glsl */ `
  attribute vec3 velocity;
  attribute vec3 nextPosition;
  attribute vec3 nextVelocity;
  attribute float orbit;
  attribute float shown;
  uniform float progress;
  uniform float pixelRatio;
  uniform vec3 grey;
  uniform vec3 orbitColors[4];
  uniform float colored;
  uniform float filtered;
  uniform float dotScale;
  uniform vec3 hiddenPlace;
  uniform float hidden;
  varying float strength;
  varying vec3 color;

  void main() {
    color = mix(grey, orbitColors[int(orbit + 0.5)], colored);

    float visibility = mix(1.0, shown, filtered);
    // Zeros mean the orbit couldn't be worked out: put the point outside the view.
    if (visibility < 0.01 || dot(position, position) < 0.5 || dot(nextPosition, nextPosition) < 0.5) {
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
    // With a filter on there are fewer, and they are what the visitor asked to see.
    float far = smoothstep(5.0, 18.0, -viewPosition.z);
    float low = 1.0 - smoothstep(1.4, 2.5, length(current));
    strength = visibility * (1.0 - 0.75 * far * low * (1.0 - filtered));
    strength *= 1.0 - hidden * step(distance(current, hiddenPlace), ${HIDDEN_REACH});
    // The few high satellites need bigger dots for their colour to show.
    float emphasis = 1.0 + 0.7 * colored * step(0.5, orbit);
    gl_PointSize = clamp(5.0 / -viewPosition.z, 1.7, 5.0) * emphasis
      * mix(1.0, dotScale, filtered) * pixelRatio;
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

/** Groups smaller than this get bigger dots, so they aren't lost against Earth. */
const SMALL_GROUP = 1000;
const FEW = 50;

/**
 * Orbits slowly turn, so a path is redrawn once the satellite is this share of the way round it. The
 * same goes for the span of its ground track. Must be less than TRACK_MARGIN.
 */
const PATH_REFRESH = 1 / 8;

/**
 * Every satellite as one point cloud, with the orbit maths done in a worker. onPath gets the orbit of
 * the satellite given to trackPath, as x, y, z points, and its ground track.
 */
export function createSatellites(onPath: (points: Float32Array, track: Track) => void): Satellites {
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
      filtered: { value: 0 },
      dotScale: { value: 1 },
      hiddenPlace: { value: new Vector3() },
      hidden: { value: 0 },
    },
  });

  const points = new Points(geometry, material);
  points.frustumCulled = false;
  points.visible = false;

  const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
  const request = (message: WorkerRequest) => worker.postMessage(message);

  // Current keyframe, the one after it, and one in reserve. Their GPU buffers are reused in turn.
  const slots: { index: number; buffer: InterleavedBuffer }[] = [];
  const requested = new Set<number>();
  let info: SatelliteInfo | undefined;
  let shown = -1;
  let coloredTarget = 0;
  let shownOnly: Uint8Array<ArrayBuffer> | undefined;
  let lastUpdate = performance.now();
  let wanted = Math.floor(Date.now() / (KEYFRAME_SECONDS * 1000));

  const isWanted = (index: number) => index >= wanted && index <= wanted + 2;
  const find = (index: number) => slots.find((slot) => slot.index === index)?.buffer;

  const requestMissing = () => {
    for (const index of requested) if (!isWanted(index)) requested.delete(index);
    for (let index = wanted; index <= wanted + 2; index++) {
      if (requested.has(index) || find(index)) continue;
      requested.add(index);
      request({ type: "keyframe", index });
    }
  };

  const searches = new Map<number, (passes: Pass[]) => void>();
  const pathSearches = new Map<number, (paths: Float32Array[]) => void>();
  let lastSearch = 0;

  let tracked: number | undefined;
  let pathTime = 0;
  let pathExpires = 0;
  let pathRequested = false;
  let heights: HeightRange | undefined;

  const refreshPath = (time: number) => {
    if (tracked === undefined || pathRequested) return;
    if (Math.abs(time - pathTime) < pathExpires) return;
    pathRequested = true;
    request({ type: "path", satellite: tracked, time });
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

    const { filtered } = material.uniforms;
    filtered!.value += ((shownOnly ? 1 : 0) - filtered!.value) * fade;

    const exact = time / (KEYFRAME_SECONDS * 1000);
    wanted = Math.floor(exact);
    if (wanted !== shown) {
      const from = find(wanted);
      const to = find(wanted + 1);
      if (from && to) show(wanted, from, to);
    }
    requestMissing();
    refreshPath(time);
    // If the worker falls behind, satellites wait at the end of their last known stretch.
    material.uniforms.progress!.value = Math.min(1, Math.max(0, exact - shown));
  };

  const ready = new Promise<SatelliteInfo>((resolve, reject) => {
    worker.addEventListener("message", ({ data }: MessageEvent<WorkerMessage>) => {
      if (data.type === "loaded") {
        const { names, orbits, noradIds, shapes, fetchedAt } = data;
        geometry.setAttribute("orbit", new BufferAttribute(orbits, 1));
        const everything = new Uint8Array(orbits.length).fill(1);
        geometry.setAttribute("shown", new BufferAttribute(everything, 1));
        const orbitCounts = orbitTypes.map(
          (_, type) => orbits.filter((orbit) => orbit === type).length,
        );
        info = {
          count: orbits.length,
          orbitCounts,
          fetchedAt,
          details: (satellite) => ({
            name: names[satellite]!,
            noradId: noradIds[satellite]!,
            meanMotion: shapes[satellite * 3]!,
            eccentricity: shapes[satellite * 3 + 1]!,
            inclination: shapes[satellite * 3 + 2]!,
            orbit: orbits[satellite]!,
          }),
          find: (noradId) => {
            const satellite = noradIds.indexOf(noradId);
            return satellite === -1 ? undefined : satellite;
          },
          search: createSearch(names, noradIds),
        };
      }
      // Ignore an orbit that arrives after a different satellite was selected.
      if (data.type === "path" && data.satellite === tracked) {
        pathRequested = false;
        pathTime = data.time;
        pathExpires = Math.min(data.period, data.span) * PATH_REFRESH;
        heights = { satellite: data.satellite, lowest: data.lowest, highest: data.highest };
        onPath(data.points, { points: data.track, time: data.time, span: data.span });
      }
      if (data.type === "paths") {
        pathSearches.get(data.id)?.(data.paths);
        pathSearches.delete(data.id);
      }
      if (data.type === "passes") {
        searches.get(data.id)?.(data.passes);
        searches.delete(data.id);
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
    moment: () => {
      const from = find(shown);
      const to = find(shown + 1);
      if (!from || !to) return undefined;
      return { from: from.array, to: to.array, progress: material.uniforms.progress!.value };
    },
    isCaughtUp: (time) => Math.floor(time / (KEYFRAME_SECONDS * 1000)) === shown,
    heights: () => (heights?.satellite === tracked ? heights : undefined),
    trackPath: (satellite) => {
      tracked = satellite;
      pathRequested = false;
      pathExpires = 0;
    },
    findPasses: (stations, { latitude, longitude }, from, until) =>
      new Promise((resolve) => {
        const id = ++lastSearch;
        searches.set(id, resolve);
        const place = { latitude, longitude };
        request({ type: "passes", id, satellites: stations, place, from, until });
      }),
    findPaths: (indices, time) =>
      new Promise((resolve) => {
        const id = ++lastSearch;
        pathSearches.set(id, resolve);
        request({ type: "paths", id, satellites: indices, time });
      }),
    setOpacity: (opacity) => {
      material.uniforms.opacity!.value = opacity;
    },
    hideAt: (place, amount) => {
      (material.uniforms.hiddenPlace!.value as Vector3).copy(place);
      material.uniforms.hidden!.value = amount;
    },
    setFilter: (shown) => {
      shownOnly = shown;
      // When a filter is cleared, the old one stays in place for the rest to fade in around.
      if (!shown) return;
      const attribute = geometry.getAttribute("shown") as BufferAttribute;
      attribute.copyArray(shown);
      attribute.needsUpdate = true;
      const count = shown.reduce((sum, value) => sum + value, 0);
      // A handful could be lost among the stars.
      material.uniforms.dotScale!.value = count < FEW ? 2.4 : count < SMALL_GROUP ? 1.6 : 1;
    },
    shown: () => shownOnly,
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
