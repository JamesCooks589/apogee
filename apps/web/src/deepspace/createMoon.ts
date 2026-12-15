import {
  DataTexture,
  Group,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  RedFormat,
  RepeatWrapping,
  ShaderMaterial,
  SphereGeometry,
  TextureLoader,
  Vector3,
  type Texture,
  type WebGLRenderer,
} from "three";
import type { Line2 } from "three/addons/lines/Line2.js";
import { EARTH_RADIUS_KM } from "../satellites/keyframe";
import { sunDirection } from "../scene/sky";
import { moonAxes } from "./moonTurn";
import { createLine, LINE, SELECTED, setPoints } from "./lines";
import { MOON_RADIUS_KM, orbitAt, orbiterAt, periodAt, type OrbitersFile } from "./orbiters";
import type { Body } from "./positions";

export const MOON_RADIUS = MOON_RADIUS_KM / EARTH_RADIUS_KM;

/** How a spacecraft orbiting the Moon is doing. */
export interface OrbiterReadings {
  /** In km above the Moon's average surface. */
  height: number;
  /** In km an hour, round the Moon. */
  speed: number;
  /** Hours to go round once. */
  period: number;
}

export interface Moon {
  object: Group;
  /** Fetches the maps, the first time. Until then, or if they fail, it's a plain grey ball. */
  load: () => void;
  setOrbiters: (file: OrbitersFile) => void;
  select: (craft: number | undefined) => void;
  /** Puts it here. radius can be more than it really is, so it can be seen from far away. */
  update: (time: number, position: Vector3, radius: number, orbits: number) => void;
  /** Where an orbiter is from the Moon's centre. Returns false when that isn't known. */
  locate: (craft: number, time: number, target: Vector3) => boolean;
  /** How far from the Moon's centre its orbit goes, in Earth radii. */
  reach: (craft: number, time: number) => number | undefined;
  measure: (craft: number, time: number) => OrbiterReadings | undefined;
  dispose: () => void;
}

const vertexShader = /* glsl */ `
  varying vec2 mapUv;
  varying vec3 surfaceNormal;
  void main() {
    mapUv = uv;
    surfaceNormal = normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Worked out in the Moon's own axes, with its north pole along y.
const fragmentShader = /* glsl */ `
  uniform sampler2D surfaceMap;
  uniform sampler2D slopesMap;
  uniform vec3 sun;
  varying vec2 mapUv;
  varying vec3 surfaceNormal;

  // One map holds both: eastward slopes in the top half and northward ones in the bottom half.
  float slope(float half_) {
    float v = clamp(mapUv.y, 0.003, 0.997) * 0.5 + half_;
    return (texture2D(slopesMap, vec2(mapUv.x, v)).r - 0.502) * 2.0;
  }

  void main() {
    vec3 up = normalize(surfaceNormal);
    vec3 east = normalize(cross(vec3(0.0, 1.0, 0.0), up) + vec3(1e-5, 0.0, 0.0));
    vec3 north = cross(up, east);
    // A little steeper than they are, or they'd hardly show from this far away.
    vec3 ground = normalize(up - 0.75 * (east * slope(0.5) + north * slope(0.0)));

    float tone = pow(texture2D(surfaceMap, mapUv).r, 2.2);
    // There's no air to soften the edge of night, but high ground catches the Sun a little past it.
    float day = smoothstep(-0.04, 0.06, dot(up, sun));
    float daylight = day * pow(max(0.0, dot(ground, sun)), 0.8);
    gl_FragColor = vec4(vec3(0.98, 0.99, 1.0) * tone * (0.012 + 0.95 * daylight), 1.0);
    #include <colorspace_fragment>
  }
`;

function plain(value: number): Texture {
  const texture = new DataTexture(new Uint8Array([value]), 1, 1, RedFormat);
  texture.needsUpdate = true;
  return texture;
}

/** The Moon, and the spacecraft orbiting it. */
export function createMoon(renderer: WebGLRenderer): Moon {
  const object = new Group();
  const uniforms = {
    surfaceMap: { value: plain(187) },
    slopesMap: { value: plain(128) },
    sun: { value: new Vector3(1, 0, 0) },
  };
  const globe = new Mesh(
    new SphereGeometry(1, 128, 64),
    new ShaderMaterial({ vertexShader, fragmentShader, uniforms }),
  );
  object.add(globe);

  let disposed = false;
  let loading = false;
  const loadMap = async (name: string, uniform: { value: Texture }) => {
    const url = `${import.meta.env.BASE_URL}moon/${name}.webp`;
    const texture = await new TextureLoader().loadAsync(url);
    if (disposed) return texture.dispose();
    texture.format = RedFormat;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.wrapS = RepeatWrapping;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    renderer.initTexture(texture);
    uniform.value.dispose();
    uniform.value = texture;
  };

  let step = 1;
  let orbits: { body: Body; line: Line2; drawnAt: number }[] = [];
  let selected: number | undefined;
  const find = (craft: number) => orbits.find(({ body }) => body.id === craft)?.body;
  const axes = new Matrix4();
  const point = new Vector3();

  const clearOrbits = () => {
    for (const { line } of orbits) {
      line.removeFromParent();
      line.geometry.dispose();
      line.material.dispose();
    }
  };

  const locate: Moon["locate"] = (craft, time, target) => {
    const body = find(craft);
    return body !== undefined && orbiterAt(body, step, time, target);
  };

  return {
    object,
    load: () => {
      if (loading) return;
      loading = true;
      Promise.all([
        loadMap("surface", uniforms.surfaceMap),
        loadMap("slopes", uniforms.slopesMap),
      ]).catch((error: unknown) => {
        console.error(error);
        // Tried again next time.
        loading = false;
      });
    },
    setOrbiters: (file) => {
      clearOrbits();
      step = file.step;
      orbits = file.bodies.map((body) => {
        const line = createLine(1);
        object.add(line);
        return { body, line, drawnAt: NaN };
      });
    },
    select: (craft) => {
      selected = craft;
      for (const orbit of orbits) orbit.drawnAt = NaN;
    },
    update: (time, position, radius, strength) => {
      object.position.copy(position);
      globe.scale.setScalar(radius);
      globe.quaternion.setFromRotationMatrix(moonAxes(time, axes));
      uniforms.sun.value.copy(sunDirection(time)).applyMatrix4(axes.transpose());
      const anySelected = selected !== undefined && find(selected) !== undefined;
      for (const orbit of orbits) {
        const { body, line } = orbit;
        line.material.visible = strength > 0.01;
        if (!line.material.visible) continue;
        const period = periodAt(body, step, time);
        // Orbits hardly change from one time round to the next.
        if (!(Math.abs(time - orbit.drawnAt) < (period ?? 3600) * 30)) {
          orbit.drawnAt = time;
          const color = body.id === selected ? SELECTED : LINE;
          setPoints(line, orbitAt(body, step, time), 1, color);
          line.renderOrder = body.id === selected ? 1 : 0;
        }
        line.material.linewidth = body.id === selected ? 1.5 : 1;
        line.material.opacity = strength * (body.id === selected ? 0.95 : anySelected ? 0.3 : 0.6);
      }
    },
    locate,
    reach: (craft, time) => {
      const body = find(craft);
      if (!body) return undefined;
      const points = orbitAt(body, step, time);
      let farthest = 0;
      for (let i = 0; i < points.length; i += 3) {
        farthest = Math.max(farthest, point.fromArray(points, i).length());
      }
      return farthest || undefined;
    },
    measure: (craft, time) => {
      const body = find(craft);
      const period = body && periodAt(body, step, time);
      const next = new Vector3();
      if (!period || !locate(craft, time, point)) return undefined;
      const height = point.length() * EARTH_RADIUS_KM - MOON_RADIUS_KM;
      // The other way at the very end of what's known.
      if (!locate(craft, time + 1000, next) && !locate(craft, time - 1000, next)) return undefined;
      const speed = next.distanceTo(point) * EARTH_RADIUS_KM * 3600;
      return { height, speed, period: period / 3600 };
    },
    dispose: () => {
      disposed = true;
      clearOrbits();
      uniforms.surfaceMap.value.dispose();
      uniforms.slopesMap.value.dispose();
      globe.geometry.dispose();
      globe.material.dispose();
    },
  };
}
