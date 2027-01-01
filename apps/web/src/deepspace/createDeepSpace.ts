import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  MathUtils,
  Matrix4,
  Points,
  ShaderMaterial,
  Vector3,
} from "three";
import { EARTH_RADIUS_KM } from "../satellites/keyframe";
import { sunDirection } from "../scene/sky";
import { craftById, regions, type Region } from "./crafts";
import { siteBySlug, siteDirection, sites } from "../landing/sites";
import { MOON_RADIUS, type Moon } from "./createMoon";
import type { Fades } from "./depth";
import { createLine, LINE, SELECTED, setPoints } from "./lines";
import { moonAxes } from "./moonTurn";
import { bodyAt, L_DISTANCE, loopOf, MOON, ringOf, sunAxes, type DeepSpaceFile } from "./positions";

/** Something worth a name once you're zoomed out. */
export interface Landmark {
  id: number | "earth" | "sun" | Region | SiteId;
  name: string;
  /** A spacecraft, which can be selected. */
  craft?: boolean;
}

/** A landing site on the Moon, as a landmark. */
export type SiteId = `site:${string}`;

export const isSite = (id: Landmark["id"]): id is SiteId =>
  typeof id === "string" && id.startsWith("site:");

/** Which site a landmark is. */
export const slugOf = (id: SiteId) => id.slice("site:".length);

/** How far in the view has gone to look at one thing, from 0 to 1. */
export interface Closeness {
  /** How far what's around L1 and L2 has faded. */
  apart: number;
  /** How strongly what's orbiting the Moon shows. */
  moon: number;
  /** How far the orbits there, and the names on them, have faded, up close to one of them. */
  apartAtMoon: number;
}

export interface DeepSpace {
  object: Group;
  landmarks: Landmark[];
  /** Puts everything where it is at this time. pixel is how big a CSS pixel is at a distance of 1. */
  update: (
    time: number,
    camera: Vector3,
    pixel: number,
    fades: Fades,
    closeness: Closeness,
  ) => void;
  /** Where a landmark is. Returns false when that isn't known. */
  locate: (id: Landmark["id"], time: number, target: Vector3) => boolean;
  /** How strongly it shows now, from 0 to 1. */
  strength: (id: Landmark["id"]) => number;
  /** Make this spacecraft's path stand out, or none. */
  select: (craft: number | undefined) => void;
  setPixelRatio: (pixelRatio: number) => void;
  /** Points round the edge of Earth, the Moon's orbit and one region, in the axes from sunAxes. */
  outline: (region: Region, time: number) => Vector3[];
  dispose: () => void;
}

const DAY = 24 * 60 * 60 * 1000;
/** As far as it gets from Earth. */
const MOON_FARTHEST = 406_700 / EARTH_RADIUS_KM;
/** Once round Earth, against the stars. */
const MOON_MONTH = 27.32 * DAY;
/** Once round L1 or L2, or close to it. The loops don't join up, so they fade out on the way back. */
const LOOP = 178 * DAY;
/** How far along the line to the Sun its name goes. */
const SUN_SIGN = -L_DISTANCE * 1.42;
/** Paths end where things are now, so they're redrawn when the time has moved by this much. */
const PATH_REFRESH = DAY / 4;
/** From far away the Moon is drawn bigger than it is, so there's something to see. In CSS pixels. */
const MOON_SMALLEST = 2.5;

const glowVertexShader = /* glsl */ `
  uniform float size;
  void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = size;
  }
`;

const glowFragmentShader = /* glsl */ `
  uniform vec3 color;
  uniform float opacity;
  void main() {
    float out_ = length(gl_PointCoord - 0.5) * 2.0;
    float light = pow(max(0.0, 1.0 - out_), 2.4);
    gl_FragColor = vec4(color, opacity * light);
    #include <colorspace_fragment>
  }
`;

/** The Moon and the spacecraft around L1 and L2, which show as you zoom out past the satellites. */
export function createDeepSpace(file: DeepSpaceFile, globe: Moon): DeepSpace {
  const object = new Group();
  const sun = new Vector3(1, 0, 0);

  const moon = file.bodies.find(({ id }) => id === MOON);
  const spacecraft = file.bodies.filter(({ id }) => id !== MOON && craftById(id));
  // Those in a high orbit round Earth go round it in rings, and the rest in loops round L1 or L2.
  const rings = spacecraft.flatMap((body) => {
    const period = craftById(body.id)!.period;
    return period ? [{ body, line: createLine(1), period: period * DAY }] : [];
  });
  let selected: number | undefined;

  const moonPath = createLine(1);
  let pathTime = NaN;

  const glowGeometry = new BufferGeometry();
  glowGeometry.setAttribute("position", new BufferAttribute(new Float32Array(3), 3));
  const glow = new Points(
    glowGeometry,
    new ShaderMaterial({
      vertexShader: glowVertexShader,
      fragmentShader: glowFragmentShader,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: {
        size: { value: 1 },
        opacity: { value: 0 },
        color: { value: new Color("#b4c6d8") },
      },
    }),
  );
  glow.frustumCulled = false;
  let pixelRatio = 1;

  // Turned every frame to stay lined up with the Sun.
  const turning = new Group();
  turning.matrixAutoUpdate = false;
  const axis = createLine(1);
  setPoints(axis, new Float32Array([L_DISTANCE, 0, 0, SUN_SIGN, 0, 0]), 1);
  turning.add(axis);
  const loops = spacecraft
    .filter(({ id }) => !craftById(id)!.period)
    .map((body) => {
      const line = createLine(1);
      turning.add(line);
      return { body, line };
    });

  const drawPaths = (time: number) => {
    pathTime = time;
    if (moon) setPoints(moonPath, ringOf(moon, time, MOON_MONTH), 1);
    for (const { body, line } of loops) {
      const chosen = body.id === selected;
      setPoints(line, loopOf(body, time, time - LOOP), 0, chosen ? SELECTED : LINE);
      line.renderOrder = chosen ? 1 : 0;
    }
    for (const { body, line, period } of rings) {
      const chosen = body.id === selected;
      setPoints(line, ringOf(body, time, period), 1, chosen ? SELECTED : LINE);
      line.renderOrder = chosen ? 1 : 0;
    }
  };

  object.add(globe.object, moonPath, turning, glow, ...rings.map(({ line }) => line));

  const axes = new Matrix4();
  const point = new Vector3();
  const centre = new Vector3();
  let fades: Fades | undefined;
  let atMoon = 0;
  /** The same, but not faded up close to what's orbiting it: for the Moon itself. */
  let nearMoon = 0;
  const camera = new Vector3();
  let lastTime = 0;
  const sitePoint = new Vector3();
  const siteCentre = new Vector3();
  const moonAxesNow = new Matrix4();
  const upward = new Vector3();
  const towardsCamera = new Vector3();

  const locate: DeepSpace["locate"] = (id, time, target) => {
    if (id === "earth") {
      target.set(0, 0, 0);
      return true;
    }
    if (isSite(id)) {
      const site = siteBySlug(slugOf(id));
      if (!site || !moon || !bodyAt(moon, time, centre)) return false;
      siteDirection(site, target).applyMatrix4(moonAxes(time, moonAxesNow));
      target.multiplyScalar(MOON_RADIUS).add(centre);
      return true;
    }
    if (typeof id === "string") {
      const along = { l1: -L_DISTANCE, l2: L_DISTANCE, sun: SUN_SIGN }[id];
      target.copy(sunDirection(time)).multiplyScalar(-along);
      return true;
    }
    if (craftById(id)?.region === "moon" && id !== MOON) {
      if (!moon || !bodyAt(moon, time, centre) || !globe.locate(id, time, target)) return false;
      target.add(centre);
      return true;
    }
    const body = file.bodies.find((candidate) => candidate.id === id);
    return body !== undefined && bodyAt(body, time, target);
  };

  return {
    object,
    landmarks: [
      { id: "earth", name: "Earth" },
      ...(moon ? [{ id: MOON, name: "Moon", craft: true }] : []),
      ...spacecraft.map(({ id }) => ({ id, name: craftById(id)!.name, craft: true })),
      ...(moon ? sites.map(({ slug, name }) => ({ id: `site:${slug}` as const, name })) : []),
      { id: "l1", name: regions.l1.name },
      { id: "l2", name: regions.l2.name },
      { id: "sun", name: "To the Sun" },
    ],
    locate,
    strength: (id) => {
      if (!fades) return 0;
      if (id === "earth") return fades.moon;
      // Once it fills the view it doesn't need a name.
      if (id === MOON) return fades.moon * (1 - nearMoon);
      if (isSite(id)) {
        // Only up close, and fading out towards the edge, where the names would crowd together.
        if (!moon || atMoon < 0.01 || !locate(id, lastTime, sitePoint)) return 0;
        if (!bodyAt(moon, lastTime, siteCentre)) return 0;
        upward.subVectors(sitePoint, siteCentre).normalize();
        towardsCamera.subVectors(camera, sitePoint).normalize();
        return atMoon * MathUtils.smoothstep(upward.dot(towardsCamera), 0.15, 0.45);
      }
      return typeof id === "number" && craftById(id)?.region === "moon" ? atMoon : fades.l2;
    },
    update: (time, cameraAt, pixel, whole, { apart, moon: near, apartAtMoon }) => {
      nearMoon = near;
      lastTime = time;
      camera.copy(cameraAt);
      atMoon = near * (1 - apartAtMoon);
      const next = { ...whole, l2: whole.l2 * (1 - apart) };
      fades = next;
      sun.copy(sunDirection(time));

      globe.object.visible = moon !== undefined && bodyAt(moon, time, point);
      if (globe.object.visible) {
        const smallest = camera.distanceTo(point) * pixel * MOON_SMALLEST * next.moon;
        globe.update(time, point, Math.max(MOON_RADIUS, smallest), atMoon);
      }
      if (!(Math.abs(time - pathTime) < PATH_REFRESH)) drawPaths(time);
      moonPath.material.opacity = 0.7 * next.moon * (1 - 0.6 * near);

      turning.visible = next.l2 > 0;
      turning.matrix.copy(sunAxes(time, axes));
      axis.material.opacity = 0.25 * next.l2;
      for (const { body, line } of loops) {
        const dim = selected !== undefined && body.id !== selected;
        line.material.opacity = (dim ? 0.4 : 0.9) * next.l2;
      }
      for (const { body, line } of rings) {
        const dim = selected !== undefined && body.id !== selected;
        // Seen with the Moon's orbit, which it's inside.
        line.material.opacity = (dim ? 0.4 : 0.9) * next.moon * (1 - apart);
      }

      glow.visible = next.glow > 0;
      // Otherwise it would shine through a spacecraft in front of it.
      glow.material.depthTest = apart > 0.5;
      glow.material.uniforms.opacity!.value = 0.75 * next.glow;
      // At least as wide as the ring of geostationary satellites, until that's too small to see.
      const ring = 6.6 / (camera.length() * pixel);
      glow.material.uniforms.size!.value = Math.max(34, ring * 2.6) * pixelRatio;
    },
    select: (craft) => {
      selected = craft;
      globe.select(craft);
      pathTime = NaN;
    },
    setPixelRatio: (next) => {
      pixelRatio = next;
    },
    outline: (region, time) => {
      const points = [new Vector3(), new Vector3(region === "l2" ? L_DISTANCE : SUN_SIGN, 0, 0)];
      for (let turn = 0; turn < 12; turn++) {
        const angle = (turn * Math.PI) / 6;
        points.push(new Vector3(Math.cos(angle), 0, Math.sin(angle)).multiplyScalar(MOON_FARTHEST));
      }
      for (const { body } of loops) {
        if (craftById(body.id)!.region !== region) continue;
        // Not all the way back, because one that's just arrived started out from Earth.
        const loop = loopOf(body, time, time - LOOP / 2);
        for (let i = 0; i < loop.length; i += 30) points.push(new Vector3().fromArray(loop, i));
      }
      return points;
    },
    dispose: () => {
      glowGeometry.dispose();
      glow.material.dispose();
      for (const line of [moonPath, axis, ...[...loops, ...rings].map(({ line }) => line)]) {
        line.geometry.dispose();
        line.material.dispose();
      }
    },
  };
}
