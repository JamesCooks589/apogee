// Builds simple shapes for the big fleets that have no model to download, from the sizes their
// makers have published or that are reported for them. They're for illustration: about the right
// size, with a simplified layout and none of the details.
// Usage: pnpm built-models
//
// Only needed to change how they look: the results are committed.
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { Document, NodeIO } from "@gltf-transform/core";

const OUTPUT = fileURLToPath(new URL("../apps/web/public/models/", import.meta.url));

/** Linear colours, as glTF wants them. */
const finishes = {
  // Mirror film and black paint, to keep it dark as seen from the ground.
  body: { colour: [0.32, 0.33, 0.35], metal: 0.8, rough: 0.35 },
  antenna: { colour: [0.035, 0.035, 0.04], metal: 0.1, rough: 0.7 },
  cells: { colour: [0.015, 0.022, 0.06], metal: 0.3, rough: 0.35 },
  frame: { colour: [0.45, 0.46, 0.48], metal: 0.6, rough: 0.5 },
};

/** A box between two corners, in metres. */
const box = (finish, [x0, y0, z0], [x1, y1, z1]) => ({
  finish,
  min: [x0, y0, z0],
  max: [x1, y1, z1],
});

/**
 * Starlink V2 Mini, in the axes the app uses: y away from Earth, z ahead. SpaceX gives two solar
 * wings about 30 m from tip to tip and 52.5 m² each. The flat body, 4.1 m by 2.7 m, is how it's
 * usually given and fits photos of them stacked for launch; its thickness is a guess from those.
 * Phased-array antennas face Earth. The wings are drawn flat, though really they turn to the Sun.
 */
function starlinkV2Mini() {
  const [halfWidth, halfThick, halfLength] = [1.35, 0.15, 2.05];
  const parts = [
    box("body", [-halfWidth, -halfThick, -halfLength], [halfWidth, halfThick, halfLength]),
  ];
  // Four antennas underneath, a little proud of the body.
  for (const x of [-0.68, 0.68]) {
    for (const z of [-1.02, 1.02]) {
      parts.push(
        box("antenna", [x - 0.6, -halfThick - 0.03, z - 0.92], [x + 0.6, -halfThick, z + 0.92]),
      );
    }
  }
  // Each wing is 13 m long and 4 m wide, on a short arm from the side of the body.
  const [wingStart, wingLength, halfWing, halfSheet] = [halfWidth + 0.35, 13, 2, 0.02];
  for (const side of [-1, 1]) {
    const along = (from, to) => (side > 0 ? [from, to] : [-to, -from]);
    const [armFrom, armTo] = along(halfWidth, wingStart);
    parts.push(box("frame", [armFrom, -0.05, -0.12], [armTo, 0.05, 0.12]));
    const [from, to] = along(wingStart, wingStart + wingLength);
    parts.push(box("cells", [from, -halfSheet, -halfWing], [to, halfSheet, halfWing]));
    // Seams between its panels, so it reads as folded panels rather than one sheet.
    for (let seam = 0; seam <= 8; seam++) {
      const at = wingStart + (seam * wingLength) / 8;
      const [left, right] = along(at - 0.04, at + 0.04);
      parts.push(
        box("frame", [left, -halfSheet - 0.005, -halfWing], [right, halfSheet + 0.005, halfWing]),
      );
    }
  }
  return parts;
}

/**
 * OneWeb's first generation, in the same axes. Reported as a body about 1.3 m long and 1 m across,
 * with two solar panels about 5 m from tip to tip; no sheet from OneWeb gives more. The Ku-band
 * antennas for users and the Ka-band ones for ground stations face Earth; their layout is a guess
 * from photos.
 */
function oneweb() {
  const [halfWidth, halfHeight, halfLength] = [0.5, 0.5, 0.65];
  const parts = [
    box("body", [-halfWidth, -halfHeight, -halfLength], [halfWidth, halfHeight, halfLength]),
  ];
  const under = -halfHeight;
  // Two Ku-band antennas, side by side along its length.
  for (const z of [-0.33, 0.33]) {
    parts.push(box("antenna", [-0.42, under - 0.06, z - 0.28], [0.42, under, z + 0.28]));
  }
  // Two smaller Ka-band antennas for the ground stations, standing below them.
  for (const x of [-0.3, 0.3]) {
    parts.push(box("frame", [x - 0.05, under - 0.2, -0.05], [x + 0.05, under - 0.06, 0.05]));
    parts.push(box("antenna", [x - 0.15, under - 0.24, -0.15], [x + 0.15, under - 0.2, 0.15]));
  }
  // Each panel is two sheets, 2.5 m from the middle to its tip, on a short arm.
  const [panelStart, tip, halfPanel, halfSheet] = [halfWidth + 0.2, 2.5, 0.5, 0.02];
  for (const side of [-1, 1]) {
    const along = (from, to) => (side > 0 ? [from, to] : [-to, -from]);
    const [armFrom, armTo] = along(halfWidth, panelStart);
    parts.push(box("frame", [armFrom, -0.04, -0.06], [armTo, 0.04, 0.06]));
    const [from, to] = along(panelStart, tip);
    parts.push(box("cells", [from, -halfSheet, -halfPanel], [to, halfSheet, halfPanel]));
    for (const at of [panelStart, (panelStart + tip) / 2, tip]) {
      const [left, right] = along(at - 0.02, at + 0.02);
      parts.push(
        box("frame", [left, -halfSheet - 0.005, -halfPanel], [right, halfSheet + 0.005, halfPanel]),
      );
    }
  }
  return parts;
}

const shapes = [
  { name: "starlink-v2-mini", parts: starlinkV2Mini() },
  { name: "oneweb", parts: oneweb() },
];

/** The six faces of a box, each with its own corners so that the edges stay sharp. */
function boxGeometry({ min, max }) {
  const positions = [];
  const normals = [];
  const indices = [];
  for (let axis = 0; axis < 3; axis++) {
    for (const sign of [-1, 1]) {
      const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
      const start = positions.length / 3;
      for (const [a, b] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]) {
        const corner = [0, 0, 0];
        corner[axis] = sign > 0 ? max[axis] : min[axis];
        corner[u] = a ? max[u] : min[u];
        corner[v] = b ? max[v] : min[v];
        positions.push(...corner);
        const normal = [0, 0, 0];
        normal[axis] = sign;
        normals.push(...normal);
      }
      // Counter-clockwise seen from outside.
      if (sign > 0) indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
      else indices.push(start, start + 2, start + 1, start, start + 3, start + 2);
    }
  }
  return { positions, normals, indices };
}

const io = new NodeIO();
for (const { name, parts } of shapes) {
  const document = new Document();
  const buffer = document.createBuffer();
  const scene = document.createScene(name);
  const node = document.createNode(name);
  scene.addChild(node);
  const mesh = document.createMesh(name);
  node.setMesh(mesh);
  // One primitive for each finish, from all the boxes with it.
  for (const [finishName, finish] of Object.entries(finishes)) {
    const boxes = parts.filter((part) => part.finish === finishName);
    if (!boxes.length) continue;
    const all = { positions: [], normals: [], indices: [] };
    for (const part of boxes) {
      const { positions, normals, indices } = boxGeometry(part);
      const offset = all.positions.length / 3;
      all.positions.push(...positions);
      all.normals.push(...normals);
      all.indices.push(...indices.map((index) => index + offset));
    }
    const accessor = (type, array) =>
      document.createAccessor().setType(type).setArray(array).setBuffer(buffer);
    const material = document
      .createMaterial(finishName)
      .setBaseColorFactor([...finish.colour, 1])
      .setMetallicFactor(finish.metal)
      .setRoughnessFactor(finish.rough)
      .setDoubleSided(true);
    mesh.addPrimitive(
      document
        .createPrimitive()
        .setMaterial(material)
        .setAttribute("POSITION", accessor("VEC3", new Float32Array(all.positions)))
        .setAttribute("NORMAL", accessor("VEC3", new Float32Array(all.normals)))
        .setIndices(accessor("SCALAR", new Uint32Array(all.indices))),
    );
  }
  const bytes = await io.writeBinary(document);
  await writeFile(`${OUTPUT}${name}.glb`, bytes);
  console.log(`${name}: ${parts.length} boxes, ${Math.round(bytes.length / 1024)} KB`);
}
