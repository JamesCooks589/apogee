import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Matrix4,
  Mesh,
  Points,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { EARTH_RADIUS_KM } from "../satellites/keyframe";
import { sunDirection } from "../scene/sky";
import { craftById, regions, type Region } from "./crafts";
import type { Fades } from "./depth";
import { bodyAt, L_DISTANCE, loopOf, MOON, pathOf, sunAxes, type DeepSpaceFile } from "./positions";

/** Something worth a name once you're zoomed out. */
export interface Landmark {
  id: number | "earth" | "sun" | Region;
  name: string;
  /** A spacecraft, which can be selected. */
  craft?: boolean;
}

export interface DeepSpace {
  object: Group;
  landmarks: Landmark[];
  /** Puts everything where it is at this time. pixel is how big a CSS pixel is at a distance of 1.
   * apart is how far what's around L1 and L2 has faded, for a close look at one spacecraft. */
  update: (time: number, camera: Vector3, pixel: number, fades: Fades, apart: number) => void;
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
const MOON_RADIUS = 1737.4 / EARTH_RADIUS_KM;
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

const moonVertexShader = /* glsl */ `
  varying vec3 surfaceNormal;
  void main() {
    surfaceNormal = normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const moonFragmentShader = /* glsl */ `
  uniform vec3 sun;
  uniform float opacity;
  varying vec3 surfaceNormal;
  void main() {
    float daylight = smoothstep(-0.02, 0.35, dot(normalize(surfaceNormal), sun));
    gl_FragColor = vec4(vec3(0.5, 0.52, 0.54) * (0.04 + 0.8 * daylight), opacity);
    #include <colorspace_fragment>
  }
`;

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

function createLine(width: number): Line2 {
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

const LINE = new Color("#98a0a6");
const SELECTED = new Color("#ff6a2b");
const SPACE = new Color("#090a0b");

/** Draws a path that fades into the background, down to some share of its strength. */
function setPoints(line: Line2, points: Float32Array, end: number, start = LINE) {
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

/** The Moon and the spacecraft around L1 and L2, which show as you zoom out past the satellites. */
export function createDeepSpace(file: DeepSpaceFile): DeepSpace {
  const object = new Group();
  const sun = new Vector3(1, 0, 0);

  const moon = file.bodies.find(({ id }) => id === MOON);
  const spacecraft = file.bodies.filter(({ id }) => craftById(id));
  let selected: number | undefined;

  const moonMesh = new Mesh(
    new SphereGeometry(1, 48, 24),
    new ShaderMaterial({
      vertexShader: moonVertexShader,
      fragmentShader: moonFragmentShader,
      transparent: true,
      uniforms: { sun: { value: sun }, opacity: { value: 0 } },
    }),
  );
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
  const loops = spacecraft.map((body) => {
    const line = createLine(1);
    turning.add(line);
    return { body, line };
  });

  const drawPaths = (time: number) => {
    pathTime = time;
    if (moon) setPoints(moonPath, pathOf(moon, time, time - MOON_MONTH), 0.3);
    for (const { body, line } of loops) {
      const chosen = body.id === selected;
      setPoints(line, loopOf(body, time, time - LOOP), 0, chosen ? SELECTED : LINE);
      line.renderOrder = chosen ? 1 : 0;
    }
  };

  object.add(moonMesh, moonPath, turning, glow);

  const axes = new Matrix4();
  const point = new Vector3();
  let fades: Fades | undefined;

  const locate: DeepSpace["locate"] = (id, time, target) => {
    if (id === "earth") {
      target.set(0, 0, 0);
      return true;
    }
    if (typeof id === "string") {
      const along = { l1: -L_DISTANCE, l2: L_DISTANCE, sun: SUN_SIGN }[id];
      target.copy(sunDirection(time)).multiplyScalar(-along);
      return true;
    }
    const body = file.bodies.find((candidate) => candidate.id === id);
    return body !== undefined && bodyAt(body, time, target);
  };

  return {
    object,
    landmarks: [
      { id: "earth", name: "Earth" },
      ...(moon ? [{ id: MOON, name: "Moon" }] : []),
      ...spacecraft.map(({ id }) => ({ id, name: craftById(id)!.name, craft: true })),
      { id: "l1", name: regions.l1.name },
      { id: "l2", name: regions.l2.name },
      { id: "sun", name: "To the Sun" },
    ],
    locate,
    strength: (id) => {
      if (!fades) return 0;
      if (id === "earth") return fades.moon;
      return id === MOON ? fades.moon : fades.l2;
    },
    update: (time, camera, pixel, whole, apart) => {
      const next = { ...whole, l2: whole.l2 * (1 - apart) };
      fades = next;
      sun.copy(sunDirection(time));

      moonMesh.visible = moon !== undefined && bodyAt(moon, time, point);
      if (moonMesh.visible) {
        moonMesh.position.copy(point);
        const smallest = camera.distanceTo(point) * pixel * MOON_SMALLEST * next.moon;
        moonMesh.scale.setScalar(Math.max(MOON_RADIUS, smallest));
      }
      moonMesh.material.uniforms.opacity!.value = 1;
      if (!(Math.abs(time - pathTime) < PATH_REFRESH)) drawPaths(time);
      moonPath.material.opacity = 0.7 * next.moon;

      turning.visible = next.l2 > 0;
      turning.matrix.copy(sunAxes(time, axes));
      axis.material.opacity = 0.25 * next.l2;
      for (const { body, line } of loops) {
        const dim = selected !== undefined && body.id !== selected;
        line.material.opacity = (dim ? 0.4 : 0.9) * next.l2;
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
      moonMesh.geometry.dispose();
      moonMesh.material.dispose();
      glowGeometry.dispose();
      glow.material.dispose();
      for (const line of [moonPath, axis, ...loops.map(({ line }) => line)]) {
        line.geometry.dispose();
        line.material.dispose();
      }
    },
  };
}
