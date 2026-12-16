import {
  AdditiveBlending,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  type Matrix4,
  Mesh,
  ShaderMaterial,
  Vector3,
} from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { METRE } from "./approach";

export interface Beam {
  object: Group;
  /**
   * Draws it from a spacecraft at this position, turned to these axes. reach is how long the line
   * should be, strength is how strongly it shows, and light is the same for the light up close.
   */
  place: (position: Vector3, axes: Matrix4, reach: number, strength: number, light: number) => void;
  dispose: () => void;
}

/** Where the middle of Webb's main mirror is, and how wide the mirror is, in metres. */
const MIRROR = new Vector3(0, 0.95, 1.6);
const MIRROR_RADIUS = 3.1;
const LIGHT_LENGTH = 70;

/** A line of length 1 that fades away towards the far end, along z. */
export function createFadingLine(color: string, width: number): Line2 {
  const geometry = new LineGeometry();
  const steps = 24;
  const points: number[] = [];
  const colors: number[] = [];
  const [near, far] = [new Color(color), new Color("#090a0b")];
  for (let i = 0; i <= steps; i++) {
    points.push(0, 0, i / steps);
    new Color().lerpColors(near, far, (i / steps) ** 0.8).toArray(colors, i * 3);
  }
  geometry.setPositions(points);
  geometry.setColors(colors);
  const line = new Line2(
    geometry,
    new LineMaterial({
      vertexColors: true,
      linewidth: width,
      transparent: true,
      depthWrite: false,
    }),
  );
  line.frustumCulled = false;
  return line;
}

/** A line from Webb to whatever it's looking at, with the light from there falling on the mirror. */
export function createBeam(): Beam {
  const object = new Group();

  const line = createFadingLine("#ff6a2b", 1.5);
  const light = new Mesh(
    new CylinderGeometry(MIRROR_RADIUS, MIRROR_RADIUS, 1, 64, 1, true)
      .rotateX(Math.PI / 2)
      .translate(0, 0, 0.5),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      uniforms: { opacity: { value: 0 }, color: { value: new Color("#ffc98a") } },
      vertexShader: /* glsl */ `
        varying float along;
        void main() {
          along = position.z;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 color;
        uniform float opacity;
        varying float along;
        void main() {
          gl_FragColor = vec4(color, opacity * pow(1.0 - along, 2.0));
          #include <colorspace_fragment>
        }
      `,
    }),
  );
  const start = new Vector3();
  const size = new Vector3();
  for (const part of [line, light]) {
    part.matrixAutoUpdate = false;
    part.frustumCulled = false;
    object.add(part);
  }

  return {
    object,
    place: (position, axes, reach, strength, lightStrength) => {
      start.copy(MIRROR).multiplyScalar(METRE).applyMatrix4(axes).add(position);
      line.visible = strength > 0.01;
      line.material.opacity = strength;
      line.matrix.copy(axes).scale(size.setScalar(reach)).setPosition(start);
      light.visible = lightStrength > 0.01;
      light.material.uniforms.opacity!.value = 0.1 * lightStrength;
      light.matrix.copy(axes).scale(size.set(1, 1, LIGHT_LENGTH).multiplyScalar(METRE));
      light.matrix.setPosition(start);
    },
    dispose: () => {
      line.geometry.dispose();
      line.material.dispose();
      light.geometry.dispose();
      light.material.dispose();
    },
  };
}
