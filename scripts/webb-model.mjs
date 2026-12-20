// Builds the Webb models from NASA's: fewer triangles, fewer materials and much smaller to download.
// webb.glb is for flying alongside, and webb-parts.glb is the same cut into parts that can fold up.
// Usage: pnpm webb-model [path to an already downloaded copy]
//
// Only needed to change how the model looks: the results are committed.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import {
  center,
  cloneDocument,
  dedup,
  join,
  meshopt,
  prune,
  simplify,
  weld,
} from "@gltf-transform/functions";
import draco3d from "draco3d";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";

const SOURCE =
  "https://raw.githubusercontent.com/nasa/NASA-3D-Resources/master/3D%20Models/" +
  "James%20Webb%20Space%20Telescope%20(B)/James%20Webb%20Space%20Telescope%20(B).glb";
const OUTPUT = new URL("../apps/web/public/models/", import.meta.url);

/** The original's 36 materials come down to these. The first whose pattern matches is used. */
const looks = [
  { name: "mirror", from: /TopReflector/, color: [1, 0.6, 0.16], metal: 1, rough: 0.16 },
  { name: "gold", from: /gold/, color: [0.75, 0.5, 0.16], metal: 0.9, rough: 0.42 },
  { name: "panel", from: /SolarPanel/, color: [0.035, 0.05, 0.16], metal: 0.5, rough: 0.3 },
  // The layer that faces the Sun, and the foil round everything on that side.
  { name: "hot", from: /PURPLEY|pmli|bronze/, color: [0.5, 0.36, 0.42], metal: 0.6, rough: 0.6 },
  { name: "shield", from: /FoilLayer/, color: [0.62, 0.64, 0.68], metal: 0.75, rough: 0.36 },
  {
    name: "silver",
    from: /silver-|silver2|mirror|white|Default/,
    color: [0.7, 0.71, 0.73],
    metal: 0.6,
    rough: 0.45,
  },
  {
    name: "grey",
    from: /bracket|grey|instrument/,
    color: [0.2, 0.2, 0.21],
    metal: 0.4,
    rough: 0.5,
  },
  { name: "black", from: /./, color: [0.045, 0.047, 0.052], metal: 0.2, rough: 0.55 },
];

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "draco3d.decoder": await draco3d.createDecoderModule(),
  "meshopt.decoder": MeshoptDecoder,
  "meshopt.encoder": MeshoptEncoder,
});

async function download() {
  const response = await fetch(SOURCE);
  if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
}

const source = process.argv[2] ? new Uint8Array(await readFile(process.argv[2])) : await download();
const document = await io.readBinary(source);
const root = document.getRoot();

// It comes compressed with Draco, which needs a much bigger decoder than meshopt does.
for (const extension of root.listExtensionsUsed()) extension.dispose();

const materials = looks.map(({ name, color, metal, rough }) =>
  document
    .createMaterial(name)
    .setBaseColorFactor([...color, 1])
    .setMetallicFactor(metal)
    .setRoughnessFactor(rough)
    .setDoubleSided(true),
);
for (const mesh of root.listMeshes()) {
  for (const primitive of mesh.listPrimitives()) {
    const name = primitive.getMaterial()?.getName() ?? "";
    primitive.setMaterial(materials[looks.findIndex(({ from }) => from.test(name))]);
  }
}

/** The separate pieces of a primitive: their triangles' corners, where those are listed, and the box it fills. */
function piecesOf(primitive) {
  const positions = primitive.getAttribute("POSITION");
  const spots = new Map();
  const parents = [];
  const find = (spot) => {
    while (parents[spot] !== spot) spot = parents[spot] = parents[parents[spot]];
    return spot;
  };
  const spotOf = Array.from({ length: positions.getCount() }, (_, vertex) => {
    const key = positions.getElement(vertex, []).map((value) => value.toFixed(3));
    if (!spots.has(key.join())) parents.push(spots.size);
    if (!spots.has(key.join())) spots.set(key.join(), spots.size);
    return spots.get(key.join());
  });
  const corners = Array.from(primitive.getIndices().getArray());
  for (let i = 0; i < corners.length; i += 3) {
    const first = find(spotOf[corners[i]]);
    for (const corner of corners.slice(i + 1, i + 3)) parents[find(spotOf[corner])] = first;
  }
  const pieces = new Map();
  corners.forEach((corner, at) => {
    const spot = find(spotOf[corner]);
    if (!pieces.has(spot)) {
      const box = { low: [0, 0, 0].fill(Infinity), high: [0, 0, 0].fill(-Infinity) };
      pieces.set(spot, { corners: [], places: [], box });
    }
    const { corners: own, places, box } = pieces.get(spot);
    own.push(corner);
    places.push(at);
    positions.getElement(corner, []).forEach((value, way) => {
      box.low[way] = Math.min(box.low[way], value);
      box.high[way] = Math.max(box.high[way], value);
    });
  });
  return [...pieces.values()];
}

/** Removes separate parts smaller than this, in metres, such as rivets. They're most of the triangles. */
function dropSmallParts(primitive, smallest) {
  const kept = piecesOf(primitive)
    .filter(({ box }) => box.high.some((high, way) => high - box.low[way] >= smallest))
    .flatMap(({ places }) => places)
    .sort((a, b) => a - b);
  const indices = primitive.getIndices();
  primitive.setIndices(
    document
      .createAccessor()
      .setType("SCALAR")
      .setArray(Uint32Array.from(kept, (place) => indices.getArray()[place]))
      .setBuffer(indices.getBuffer()),
  );
}

const count = (of) =>
  of
    .getRoot()
    .listMeshes()
    .flatMap((mesh) => mesh.listPrimitives())
    .reduce((total, primitive) => total + primitive.getIndices().getCount() / 3, 0);

const before = count(document);
for (const mesh of root.listMeshes()) {
  for (const primitive of mesh.listPrimitives()) {
    dropSmallParts(primitive, 0.12);
    if (primitive.getIndices().getCount() === 0) primitive.dispose();
  }
}

/** The front and back of the sunshield fold up along these lines across it, in metres. */
const FORE = 2.05;
const AFT = -2.3;
/** Where the solar panels fold, and the middle of the long strut that holds the second mirror. */
const PANELS = [-3, -4.06, -5.13, -6.21];
const ELBOW = 5.08;
/** The mirror's wings reach in to here. */
const WING = 1.62;

const part = (name, hinge, inside) => ({ name, hinge, inside });
/**
 * The parts, with the point each turns about and which one carries it. The first that a piece's
 * middle is inside is the one it belongs to. x is to its left, y away from the Sun and z ahead.
 */
const parts = [
  ...["fore", "middle", "aft"].flatMap((where, place) =>
    [1, 2, 3, 4, 5].map((layer) => ({
      name: `layer-${layer}-${where}`,
      hinge: [
        [0, -1.35, FORE],
        [0, 0, 0],
        [0, -1.2, AFT],
      ][place],
      inside: ({ layer: own, z }) => own === layer && (z > FORE ? 0 : z < AFT ? 2 : 1) === place,
    })),
  ),
  ...[0, 1, 2, 3, 4].map((panel) => ({
    name: `panel-${panel + 1}`,
    hinge: [
      [0, -2.25, -1.92],
      [0, -1.87, -2.99],
      [0, -1.5, -4.06],
      [0, -1.13, -5.13],
      [0, -0.76, -6.21],
    ][panel],
    on: panel ? `panel-${panel}` : undefined,
    inside: ({ solar, z }) => solar && PANELS.filter((fold) => z < fold).length === panel,
  })),
  part("pallet-fore", [0, -1.35, FORE], ({ y, z }) => z > FORE - 0.1 && y < 0),
  part("flap", [0, 0.97, -9.65], ({ z }) => z < -9.66),
  part("pallet-aft", [0, -1.2, AFT], ({ z }) => z < AFT),
  part("tip-left", [0, 0, 0], ({ x }) => x > 4),
  part("tip-right", [0, 0, 0], ({ x }) => x < -4),
  part("shade-left", [1.5, -1.17, 0], ({ x, y }) => x > 1.5 && y > -1.3 && y < -0.9),
  part("shade-right", [-1.5, -1.17, 0], ({ x, y }) => x < -1.5 && y > -1.3 && y < -0.9),
  { ...part("fin-left", [1.25, 1.9, 0], ({ fin, x }) => fin && x > 0), on: "telescope" },
  { ...part("fin-right", [-1.25, 1.9, 0], ({ fin }) => fin), on: "telescope" },
  part("telescope", [0, 0, 0], ({ strut, x, y, z }) => !strut && z < 3 && y > 0.3 && !isWing(x, z)),
  {
    ...part("wing-left", [1.5, 0, 1.3], ({ x, y, z }) => x > 0 && y > 0.3 && isWing(x, z)),
    on: "telescope",
  },
  {
    ...part("wing-right", [-1.5, 0, 1.3], ({ x, y, z }) => x < 0 && y > 0.3 && isWing(x, z)),
    on: "telescope",
  },
  { ...part("strut-near", [0, 7, 1.85], ({ strut, z }) => strut && z < ELBOW), on: "telescope" },
  { ...part("strut-far", [0, 3.75, 8.4], ({ strut }) => strut), on: "telescope" },
  { ...part("tripod", [0, 0.71, 1.88], ({ y, z }) => y > 0.3 && z >= 3), on: "telescope" },
  part("body", [0, 0, 0], () => true),
];

function isWing(x, z) {
  return Math.abs(x) > WING && z > 1;
}

/** Cuts triangles in two along a plane, so each side can move without the other. */
function cut(triangles, way, at) {
  return triangles.flatMap((triangle) => {
    const sides = [[], []];
    triangle.forEach((from, corner) => {
      const to = triangle[(corner + 1) % 3];
      const side = from.position[way] >= at ? 1 : 0;
      sides[side].push(from);
      if (to.position[way] >= at === Boolean(side)) return;
      const along = (at - from.position[way]) / (to.position[way] - from.position[way]);
      const between = (key) =>
        from[key].map((value, axis) => value + (to[key][axis] - value) * along);
      const edge = { position: between("position"), normal: between("normal") };
      sides[0].push(edge);
      sides[1].push(edge);
    });
    return sides.flatMap((corners) =>
      corners.slice(2).map((corner, i) => [corners[0], corners[i + 1], corner]),
    );
  });
}

/** Sorts every piece of a copy into the parts above. */
function takeApart(copy) {
  const buffer = copy.getRoot().listBuffers()[0];
  const scene = copy.getRoot().listScenes()[0];
  const sorted = new Map(parts.map(({ name }) => [name, new Map()]));
  const whole = copy.getRoot().listMeshes();
  for (const primitive of whole.flatMap((mesh) => mesh.listPrimitives())) {
    const material = primitive.getMaterial();
    const positions = primitive.getAttribute("POSITION");
    const normals = primitive.getAttribute("NORMAL");
    for (const { corners, box } of piecesOf(primitive)) {
      const size = box.high.map((high, way) => high - box.low[way]);
      // Counted from the Sun's side. The first is in two pieces, for its front and its back.
      const layer =
        size[0] > 9 && 1 + [1.4, 1.7, 1.95, 2.2].filter((top) => box.high[1] > top).length;
      const isSolar =
        box.high[2] < -1.8 && size[2] > 0.9 && box.high[1] < -0.39 && box.low[0] < -0.7
          ? size[0] > 2
          : /black/.test(material.getName()) && size[2] > 4 && box.high[2] < -1.8;
      const fin = box.low[1] > 1.8 && box.high[1] < 2 && size[0] > 1.3 && size[0] < 1.5;
      // Including the joint in its middle.
      const strut = box.low[1] > 3 && (size[2] > 6 || (box.low[1] > 4.4 && box.low[2] > 3));
      let triangles = [];
      for (let i = 0; i < corners.length; i += 3) {
        triangles.push(
          corners.slice(i, i + 3).map((corner) => ({
            position: positions.getElement(corner, []),
            normal: normals.getElement(corner, []),
          })),
        );
      }
      if (layer) for (const fold of [FORE, AFT]) triangles = cut(triangles, 2, fold);
      if (isSolar) for (const fold of PANELS) triangles = cut(triangles, 2, fold);
      if (strut) triangles = cut(triangles, 2, ELBOW);
      const wide = size[0] > 2 * WING && box.low[1] > 0 && box.low[2] > 1;
      if (wide) for (const side of [-WING, WING]) triangles = cut(triangles, 0, side);
      const isSplit = layer || isSolar || strut || wide;
      const middle = box.low.map((low, way) => (low + box.high[way]) / 2);
      for (const triangle of triangles) {
        const [x, y, z] = isSplit
          ? [0, 1, 2].map(
              (way) => triangle.reduce((sum, { position }) => sum + position[way], 0) / 3,
            )
          : middle;
        const part = parts.find(({ inside }) =>
          inside({ layer, solar: isSolar, strut, fin, x, y, z }),
        );
        const looks = sorted.get(part.name);
        if (!looks.has(material)) looks.set(material, []);
        looks.get(material).push(triangle);
      }
    }
  }
  for (const mesh of whole) mesh.dispose();
  for (const node of scene.listChildren()) node.dispose();

  const nodes = new Map();
  for (const { name, hinge, on } of parts) {
    const mesh = copy.createMesh(name);
    for (const [material, triangles] of sorted.get(name)) {
      const corners = triangles.flat();
      const attribute = (key, shift) =>
        copy
          .createAccessor()
          .setType("VEC3")
          .setBuffer(buffer)
          .setArray(
            new Float32Array(
              corners.flatMap((corner) => corner[key].map((value, way) => value - shift[way])),
            ),
          );
      mesh.addPrimitive(
        copy
          .createPrimitive()
          .setMaterial(material)
          .setAttribute("POSITION", attribute("position", hinge))
          .setAttribute("NORMAL", attribute("normal", [0, 0, 0])),
      );
    }
    const carrier = parts.find((part) => part.name === on);
    const node = copy
      .createNode(name)
      // In a node of its own, as shrinking the file moves and scales whichever node has the mesh.
      .addChild(copy.createNode(`${name}-shape`).setMesh(mesh))
      .setTranslation(hinge.map((value, way) => value - (carrier?.hinge[way] ?? 0)));
    nodes.set(name, node);
    (nodes.get(on) ?? scene).addChild(node);
  }
}

async function save(name, result, ...transforms) {
  await result.transform(
    prune(),
    ...transforms,
    dedup(),
    weld(),
    join({ keepNamed: true }),
    simplify({ simplifier: MeshoptSimplifier, ratio: 0.4, error: 0.0006 }),
    prune(),
    meshopt({ encoder: MeshoptEncoder, level: "high" }),
  );
  await mkdir(OUTPUT, { recursive: true });
  const bytes = await io.writeBinary(result);
  await writeFile(new URL(name, OUTPUT), bytes);
  const size = Math.round(bytes.length / 1024);
  console.log(`${name}: ${before} triangles down to ${count(result)}, ${size} KB`);
}

const copy = cloneDocument(document);
takeApart(copy);
await save("webb.glb", document, center());
await save("webb-parts.glb", copy);
