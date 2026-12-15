import {
  BackSide,
  DirectionalLight,
  Group,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PMREMGenerator,
  Quaternion,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  type Vector3,
  type WebGLRenderer,
  type WebGLRenderTarget,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { METRE } from "./approach";

export interface CraftModel {
  object: Group;
  /** Puts it somewhere, turned to these axes, with the Sun in this direction. */
  place: (position: Vector3, axes: Matrix4, sun: Vector3) => void;
  dispose: () => void;
}

/** How far it can turn before its surroundings have to be drawn again, in radians. */
const TURN = 0.05;

/**
 * What its foil and mirrors reflect. Really that's black sky, which would leave the side facing away
 * from the Sun invisible, so this is a soft light from above and in front of the model.
 */
const surroundings = new ShaderMaterial({
  side: BackSide,
  vertexShader: /* glsl */ `
    varying vec3 direction;
    void main() {
      direction = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec3 direction;
    float lamp(vec3 towards, float size) {
      return smoothstep(1.0 - size, 1.0, dot(normalize(direction), normalize(towards)));
    }
    void main() {
      vec3 light = vec3(0.1, 0.105, 0.115);
      light += vec3(1.0, 0.97, 0.92) * 0.9 * lamp(vec3(0.7, 0.5, 0.9), 0.5);
      // Where the main mirror points back to from the view people arrive at.
      light += vec3(1.0, 0.96, 0.9) * 0.85 * lamp(vec3(-0.9, -0.1, 0.6), 0.75);
      light += vec3(0.85, 0.92, 1.0) * 0.5 * lamp(vec3(-0.6, 0.9, 0.1), 0.45);
      light += vec3(0.8, 0.88, 1.0) * 0.45 * lamp(vec3(0.2, 0.4, -1.0), 0.5);
      gl_FragColor = vec4(light, 1.0);
    }
  `,
});

/** A spacecraft at its real size. Comes with its own lights, which nothing else in the scene uses. */
export async function loadCraftModel(url: string, renderer: WebGLRenderer): Promise<CraftModel> {
  const { scene: body } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);
  const materials = new Set<MeshStandardMaterial>();
  const meshes: Mesh[] = [];
  body.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    meshes.push(part);
    if (part.material instanceof MeshStandardMaterial) materials.add(part.material);
  });
  body.matrixAutoUpdate = false;

  const object = new Group();
  const light = new DirectionalLight("#fff6ea", 1.5);
  object.add(body, light, light.target);

  const sphere = new Mesh(new SphereGeometry(10, 32, 16), surroundings);
  sphere.matrixAutoUpdate = false;
  const around = new Scene();
  around.add(sphere);
  const generator = new PMREMGenerator(renderer);
  let reflected: WebGLRenderTarget | undefined;
  const turned = new Quaternion();
  const turn = new Quaternion();

  const reflect = (axes: Matrix4) => {
    sphere.matrix.copy(axes);
    const next = generator.fromScene(around);
    for (const material of materials) material.envMap = next.texture;
    reflected?.dispose();
    reflected = next;
  };

  return {
    object,
    place: (position, axes, sun) => {
      turn.setFromRotationMatrix(axes);
      if (!reflected || turn.angleTo(turned) > TURN) {
        turned.copy(turn);
        reflect(axes);
      }
      body.matrix.copy(axes).scale(sphere.scale.clone().setScalar(METRE)).setPosition(position);
      light.position.copy(sun);
    },
    dispose: () => {
      for (const mesh of meshes) mesh.geometry.dispose();
      for (const material of materials) material.dispose();
      sphere.geometry.dispose();
      reflected?.dispose();
      generator.dispose();
      light.dispose();
    },
  };
}
