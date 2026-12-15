import { BufferAttribute, BufferGeometry, Points, ShaderMaterial, type Camera } from "three";

export interface Stars {
  points: Points;
  /** Keep the stars centred on the camera, so they stay infinitely far away. */
  follow: (camera: Camera) => void;
  setOpacity: (opacity: number) => void;
  setPixelRatio: (pixelRatio: number) => void;
  dispose: () => void;
}

const DISTANCE = 500;

const vertexShader = /* glsl */ `
  attribute float magnitude;
  uniform float pixelRatio;
  varying float brightness;

  void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    // Behind everything, however far out the camera goes.
    gl_Position.z = gl_Position.w * 0.999999;
    // Five magnitudes is a hundredfold difference in light. Screens need that squeezed.
    float light = pow(10.0, -0.4 * magnitude);
    brightness = clamp(0.95 * pow(light, 0.24), 0.2, 0.95);
    gl_PointSize = clamp(2.6 * pow(light, 0.12), 1.3, 3.4) * pixelRatio;
  }
`;

const fragmentShader = /* glsl */ `
  uniform float opacity;
  varying float brightness;

  void main() {
    float edge = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(vec3(0.8, 0.86, 0.92), opacity * brightness * (1.0 - smoothstep(0.2, 1.0, edge)));
    #include <colorspace_fragment>
  }
`;

/** The real naked-eye stars. They are decoration, so if they can't load the sky is simply empty. */
export function createStars(): Stars {
  const geometry = new BufferGeometry();
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    uniforms: { opacity: { value: 0 }, pixelRatio: { value: 1 } },
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  points.visible = false;
  points.renderOrder = -1;

  const load = async () => {
    const response = await fetch(`${import.meta.env.BASE_URL}stars.bin`);
    if (!response.ok) throw new Error(`Stars answered ${response.status}`);
    // Layout is described in scripts/stars.mjs.
    const data = new Int16Array(await response.arrayBuffer());
    const count = data.length / 4;
    const positions = new Float32Array(count * 3);
    const magnitudes = new Float32Array(count);
    for (let star = 0; star < count; star++) {
      for (let axis = 0; axis < 3; axis++) {
        positions[star * 3 + axis] = (data[star * 4 + axis]! / 32767) * DISTANCE;
      }
      magnitudes[star] = data[star * 4 + 3]! / 1000;
    }
    geometry.setAttribute("position", new BufferAttribute(positions, 3));
    geometry.setAttribute("magnitude", new BufferAttribute(magnitudes, 1));
    points.visible = true;
  };
  load().catch((error: unknown) => console.error(error));

  return {
    points,
    follow: (camera) => points.position.copy(camera.position),
    setOpacity: (opacity) => {
      material.uniforms.opacity!.value = opacity;
    },
    setPixelRatio: (pixelRatio) => {
      material.uniforms.pixelRatio!.value = pixelRatio;
    },
    dispose: () => {
      geometry.dispose();
      material.dispose();
    },
  };
}
