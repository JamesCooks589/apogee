import {
  Box3,
  BoxGeometry,
  BufferGeometry,
  CapsuleGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  Vector3,
} from "three";

/** Plain grey, so nobody takes them for part of the model. */
const SOLID = new MeshStandardMaterial({ color: "#8e959b", roughness: 0.9 });
const DARK = new MeshStandardMaterial({ color: "#3a3f43", roughness: 0.9 });
const LINES = new LineBasicMaterial({ color: "#c9ced2" });
const GROUND = new MeshBasicMaterial({ color: "#1d2124", transparent: true, opacity: 0.7 });

export interface Comparison {
  /** In metres, beside or under the model. */
  group: Group;
  /** What's there, for the words under the view. */
  caption: string;
  dispose: () => void;
}

/** A person 1.8 m tall, standing on y = 0. */
function person(): Group {
  const figure = new Group();
  const body = new Mesh(new CapsuleGeometry(0.22, 1.1, 4, 12), SOLID);
  body.position.y = 0.22 + 0.55;
  const head = new Mesh(new SphereGeometry(0.13, 16, 12), SOLID);
  head.position.y = 1.67;
  figure.add(body, head);
  return figure;
}

/** A single-decker bus, 12 m long along x, standing on y = 0. */
function bus(): Group {
  const vehicle = new Group();
  const box = new Mesh(new BoxGeometry(12, 2.6, 2.55), SOLID);
  box.position.y = 0.4 + 1.3;
  vehicle.add(box);
  for (const x of [-3.8, 3.8]) {
    for (const z of [-1.1, 1.1]) {
      const wheel = new Mesh(new CylinderGeometry(0.5, 0.5, 0.3, 16), DARK);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(x, 0.5, z);
      vehicle.add(wheel);
    }
  }
  return vehicle;
}

/** Flat markings on y = 0, from lines given as [x1, z1, x2, z2] in metres, around a filled ground. */
function markings(length: number, width: number, lines: number[][]): Group {
  const flat = new Group();
  const ground = new Mesh(new PlaneGeometry(length, width), GROUND);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  const points = lines.flatMap(([x1, z1, x2, z2]) => [x1!, 0, z1!, x2!, 0, z2!]);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
  flat.add(ground, new LineSegments(geometry, LINES));
  return flat;
}

const rectangle = (x: number, z: number): number[][] => [
  [-x, -z, x, -z],
  [x, -z, x, z],
  [x, z, -x, z],
  [-x, z, -x, -z],
];

/** A doubles tennis court, 23.77 m by 10.97 m, long along x. */
function tennisCourt(): Group {
  const [x, z, singles, service] = [23.77 / 2, 10.97 / 2, 8.23 / 2, 6.4];
  return markings(23.77, 10.97, [
    ...rectangle(x, z),
    [-x, -singles, x, -singles],
    [-x, singles, x, singles],
    [-service, -singles, -service, singles],
    [service, -singles, service, singles],
    [-service, 0, service, 0],
    [0, -z - 0.9, 0, z + 0.9],
  ]);
}

/** A rugby union field, 100 m between the try lines and 70 m wide, with 10 m in-goal areas. */
function rugbyField(): Group {
  const [x, z] = [50, 35];
  return markings(120, 70, [
    ...rectangle(x + 10, z),
    [-x, -z, -x, z],
    [x, -z, x, z],
    [0, -z, 0, z],
    [-28, -z, -28, z],
    [28, -z, 28, z],
  ]);
}

/**
 * Familiar things at their real size next to a model, chosen by how big it is: a person and a bus
 * beside small ones, a tennis court under ones the size of Webb, and a rugby field under the station.
 * box is the model's, in metres.
 */
export function compareWith(box: Box3): Comparison {
  const group = new Group();
  const size = box.getSize(new Vector3());
  const centre = box.getCenter(new Vector3());
  const span = Math.max(size.x, size.y, size.z);
  const floor = box.min.y;
  const beside = box.max.x + 3;
  let caption: string;

  if (span < 20) {
    const someone = person();
    someone.position.set(beside, floor, centre.z);
    const vehicle = bus();
    vehicle.position.set(beside + 9, floor, centre.z);
    group.add(someone, vehicle);
    caption = "Beside a person 1.8 m tall and a bus 12 m long.";
  } else {
    // Underneath, turned to run the same way as the model's longest side.
    const under = span < 45 ? tennisCourt() : rugbyField();
    under.position.set(centre.x, floor - 0.5, centre.z);
    if (size.z > size.x) under.rotation.y = Math.PI / 2;
    group.add(under);
    if (span < 45) {
      const someone = person();
      someone.position.set(beside, floor, centre.z);
      group.add(someone);
      caption = "Over a tennis court, beside a person 1.8 m tall.";
    } else {
      const vehicle = bus();
      vehicle.position.set(beside + 6, floor, centre.z);
      group.add(vehicle);
      caption = "Over a rugby field, beside a bus 12 m long.";
    }
  }

  return {
    group,
    caption,
    dispose: () =>
      group.traverse((part) => {
        if (part instanceof Mesh || part instanceof LineSegments) part.geometry.dispose();
      }),
  };
}
