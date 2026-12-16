import {
  AdditiveBlending,
  BackSide,
  Color,
  DataTexture,
  Group,
  LinearMipmapLinearFilter,
  Mesh,
  RedFormat,
  ShaderMaterial,
  SphereGeometry,
  TextureLoader,
  Vector3,
  type Texture,
  type WebGLRenderer,
} from "three";
import { earthRotation, sunDirection } from "./sky";

export interface Earth {
  object: Group;
  /** Resolves once the maps are in. Until then, or if they fail, Earth is a plain grey globe. */
  ready: Promise<void>;
  update: (time: number) => void;
  dispose: () => void;
}

/** Top of the visible glow, in Earth radii. Real air is far thinner than this. */
const ATMOSPHERE_RADIUS = 1.07;

const surfaceVertexShader = /* glsl */ `
  varying vec2 mapUv;
  varying vec3 surfaceNormal;
  varying vec3 worldPosition;

  void main() {
    mapUv = uv;
    surfaceNormal = normalize(mat3(modelMatrix) * normal);
    vec4 world = modelMatrix * vec4(position, 1.0);
    worldPosition = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const surfaceFragmentShader = /* glsl */ `
  uniform sampler2D surfaceMap;
  uniform sampler2D lightsMap;
  uniform vec3 sun;
  uniform vec3 tint;
  uniform vec3 lightColor;
  varying vec2 mapUv;
  varying vec3 surfaceNormal;
  varying vec3 worldPosition;

  void main() {
    vec3 normal = normalize(surfaceNormal);
    float sunHeight = dot(normal, sun);

    float tone = pow(texture2D(surfaceMap, mapUv).r, 2.2);
    // Daylight starts just past the edge, because air scatters light into the twilight zone.
    float daylight = pow(smoothstep(-0.12, 0.9, sunHeight), 0.8);
    vec3 color = tint * tone * (0.035 + 0.62 * daylight);

    float night = 1.0 - smoothstep(-0.18, 0.0, sunHeight);
    float lights = pow(texture2D(lightsMap, mapUv).r, 1.6);
    color += lightColor * lights * night;

    // Looking along the surface means looking through more air.
    float grazing = 1.0 - max(0.0, dot(normal, normalize(cameraPosition - worldPosition)));
    color += tint * 0.22 * pow(grazing, 4.0) * daylight;

    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

const airVertexShader = /* glsl */ `
  varying vec3 worldPosition;

  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    worldPosition = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const airFragmentShader = /* glsl */ `
  uniform vec3 sun;
  uniform vec3 color;
  varying vec3 worldPosition;

  void main() {
    // How close this line of sight passes to the ground decides how much air it crosses.
    vec3 direction = normalize(worldPosition - cameraPosition);
    // Looking up from inside the glow, that's right here rather than somewhere behind.
    vec3 closest = cameraPosition - direction * min(dot(cameraPosition, direction), 0.0);
    float distanceOut = length(closest);
    float height = (distanceOut - 1.0) / ${(ATMOSPHERE_RADIUS - 1).toFixed(3)};
    float glow = exp(-5.0 * max(height, 0.0)) * smoothstep(1.0, 0.6, height);
    float daylight = smoothstep(-0.3, 0.6, dot(closest / distanceOut, sun));
    gl_FragColor = vec4(color, 0.55 * glow * daylight);
    #include <colorspace_fragment>
  }
`;

/** A one-pixel stand-in, so Earth can be drawn before its maps arrive. */
function plain(value: number): DataTexture {
  const texture = new DataTexture(new Uint8Array([value]), 1, 1, RedFormat);
  texture.needsUpdate = true;
  return texture;
}

export function createEarth(renderer: WebGLRenderer): Earth {
  const sun = new Vector3(1, 0, 0);
  const uniforms = {
    surfaceMap: { value: plain(105) as Texture },
    lightsMap: { value: plain(0) as Texture },
    sun: { value: sun },
    tint: { value: new Color("#eef4fa") },
    lightColor: { value: new Color("#ffecd2") },
  };

  const surface = new Mesh(
    new SphereGeometry(1, 128, 96),
    new ShaderMaterial({
      vertexShader: surfaceVertexShader,
      fragmentShader: surfaceFragmentShader,
      uniforms,
    }),
  );
  const air = new Mesh(
    new SphereGeometry(ATMOSPHERE_RADIUS, 96, 64),
    new ShaderMaterial({
      vertexShader: airVertexShader,
      fragmentShader: airFragmentShader,
      uniforms: { sun: { value: sun }, color: { value: new Color("#b4c6d8") } },
      side: BackSide,
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  );
  const object = new Group();
  object.add(surface, air);

  let disposed = false;
  const loader = new TextureLoader();
  const loadMap = async (name: string, uniform: { value: Texture }) => {
    const texture = await loader.loadAsync(`${import.meta.env.BASE_URL}earth/${name}.webp`);
    if (disposed) return texture.dispose();
    // One channel instead of four: a quarter of the graphics memory, which matters on phones.
    texture.format = RedFormat;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    // Upload now, behind the loader, rather than as a stutter on the first visible frame.
    renderer.initTexture(texture);
    uniform.value.dispose();
    uniform.value = texture;
  };
  const ready = Promise.all([
    loadMap("surface", uniforms.surfaceMap),
    loadMap("lights", uniforms.lightsMap),
  ]).then(() => undefined);

  return {
    object,
    ready,
    update: (time) => {
      sun.copy(sunDirection(time));
      surface.rotation.y = earthRotation(time);
    },
    dispose: () => {
      disposed = true;
      uniforms.surfaceMap.value.dispose();
      uniforms.lightsMap.value.dispose();
      for (const mesh of [surface, air]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}
