// Builds the Webb model from NASA's: fewer triangles, fewer materials and much smaller to download.
// Usage: pnpm webb-model [path to an already downloaded copy]
//
// Only needed to change how the model looks: the result is committed.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { center, dedup, join, meshopt, prune, simplify, weld } from "@gltf-transform/functions";
import draco3d from "draco3d";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";

const SOURCE =
  "https://raw.githubusercontent.com/nasa/NASA-3D-Resources/master/3D%20Models/" +
  "James%20Webb%20Space%20Telescope%20(B)/James%20Webb%20Space%20Telescope%20(B).glb";
const OUTPUT = fileURLToPath(new URL("../apps/web/public/models/webb.glb", import.meta.url));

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

/** Removes separate parts smaller than this, in metres, such as rivets. They're most of the triangles. */
function dropSmallParts(primitive, smallest) {
  const positions = primitive.getAttribute("POSITION");
  const indices = primitive.getIndices();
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
  const corners = Array.from(indices.getArray());
  for (let i = 0; i < corners.length; i += 3) {
    const first = find(spotOf[corners[i]]);
    for (const corner of corners.slice(i + 1, i + 3)) parents[find(spotOf[corner])] = first;
  }
  const boxes = new Map();
  for (const corner of corners) {
    const part = find(spotOf[corner]);
    const box = boxes.get(part) ?? [1, 1, 1].map(() => ({ low: Infinity, high: -Infinity }));
    positions.getElement(corner, []).forEach((value, way) => {
      box[way].low = Math.min(box[way].low, value);
      box[way].high = Math.max(box[way].high, value);
    });
    boxes.set(part, box);
  }
  const isKept = (corner) =>
    boxes.get(find(spotOf[corner])).some(({ low, high }) => high - low >= smallest);
  const kept = corners.filter((_, i) => isKept(corners[i - (i % 3)]));
  primitive.setIndices(
    document
      .createAccessor()
      .setType("SCALAR")
      .setArray(new Uint32Array(kept))
      .setBuffer(indices.getBuffer()),
  );
}

const count = () =>
  root
    .listMeshes()
    .flatMap((mesh) => mesh.listPrimitives())
    .reduce((total, primitive) => total + primitive.getIndices().getCount() / 3, 0);

const before = count();
for (const mesh of root.listMeshes()) {
  for (const primitive of mesh.listPrimitives()) {
    dropSmallParts(primitive, 0.12);
    if (primitive.getIndices().getCount() === 0) primitive.dispose();
  }
}
await document.transform(
  prune(),
  center(),
  dedup(),
  weld(),
  join(),
  simplify({ simplifier: MeshoptSimplifier, ratio: 0.4, error: 0.0006 }),
  prune(),
  meshopt({ encoder: MeshoptEncoder, level: "high" }),
);

await mkdir(new URL("../apps/web/public/models/", import.meta.url), { recursive: true });
const result = await io.writeBinary(document);
await writeFile(OUTPUT, result);
console.log(`${before} triangles down to ${count()}, ${Math.round(result.length / 1024)} KB`);
