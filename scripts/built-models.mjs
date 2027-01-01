// Builds simple shapes for the big fleets, and Tiangong, that have no model to download, from the sizes their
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
  // Tiangong's white blankets, and the copper-brown backs of its wings.
  white: { colour: [0.72, 0.72, 0.7], metal: 0.05, rough: 0.7 },
  backing: { colour: [0.3, 0.1, 0.035], metal: 0.4, rough: 0.5 },
  wingCells: { colour: [0.025, 0.012, 0.02], metal: 0.15, rough: 0.55 },
};

/** A tube along x, y or z (0, 1 or 2), from one place to another, narrowing if the radii differ. */
const tube = (finish, axis, [from, to], [startRadius, endRadius], centre = [0, 0, 0]) => ({
  finish,
  tube: { axis, from, to, startRadius, endRadius: endRadius ?? startRadius, centre },
});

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

/**
 * A solar wing of two strips side by side, as Tiangong's and its visitors' are, lying flat with its
 * cells up. It runs along z from near to far, centred on x, with a mast down the gap.
 */
function wing(parts, x, [near, far], stripWidth, gap) {
  const [z0, z1] = near < far ? [near, far] : [far, near];
  for (const side of [-1, 1]) {
    const [inner, outer] = [x + side * (gap / 2), x + side * (gap / 2 + stripWidth)];
    const [x0, x1] = inner < outer ? [inner, outer] : [outer, inner];
    parts.push(box("wingCells", [x0, 0, z0], [x1, 0.03, z1]));
    parts.push(box("backing", [x0, -0.03, z0], [x1, 0, z1]));
    // Thin bands across it, so it reads as panels.
    const bands = Math.round((z1 - z0) / 4.5);
    for (let band = 1; band < bands; band++) {
      const z = z0 + (band * (z1 - z0)) / bands;
      parts.push(box("frame", [x0, -0.035, z - 0.08], [x1, 0.035, z + 0.08]));
    }
  }
  parts.push(box("frame", [x - 0.08, -0.08, z0], [x + 0.08, 0.08, z1]));
}

/** A wing that runs along x instead: the same, turned a quarter. */
function wingAcross(parts, z, [near, far], stripWidth, gap) {
  const turned = [];
  wing(turned, z, [near, far], stripWidth, gap);
  for (const { finish, min, max } of turned) {
    parts.push({ finish, min: [min[2], min[1], min[0]], max: [max[2], max[1], max[0]] });
  }
}

/**
 * Tiangong, China's space station, in the same axes. Its three modules make a T: Tianhe along the
 * way it flies, 16.6 m long, with Wentian and Mengtian, 17.9 m each, out to the sides from the
 * round hub at its front. All three are 4.2 m across at most. Each lab carries two 27 m solar
 * wings at its outer end, over 55 m from tip to tip, each of two strips with 110 m² between them.
 * Tianhe's own two wings, a little over 12 m each, run beside the labs. A Shenzhou crew ship (9 m)
 * at the front and a Tianzhou cargo ship (10.6 m) at the back, as there usually are. Where the
 * narrower sections and Tianhe's wings go is from photos, such as CMSA's from above in 2023.
 */
function tiangong() {
  // Lengths along each module follow the drawing in the Tiangong story (story/TiangongDocking.tsx).
  const hub = 1.4;
  const front = hub;
  const back = front - 16.6;
  const parts = [
    // The round hub, drawn as a short, wide tube, with Tianhe behind it.
    tube("white", 2, [-hub, hub], [hub]),
    tube("white", 2, [front - 5.6, -hub], [1.4]),
    tube("white", 2, [front - 6, front - 5.6], [1.4, 2.1]),
    tube("white", 2, [front - 13.4, front - 6], [2.1]),
    tube("white", 2, [front - 13.8, front - 13.4], [2.1, 1.4]),
    tube("white", 2, [back, front - 13.8], [1.4]),
  ];
  // Tianhe's two wings, out to the sides beside the labs.
  for (const side of [-1, 1]) {
    parts.push(
      box("frame", [side > 0 ? 1.4 : -3.6, -0.08, -7.1], [side > 0 ? 3.6 : -1.4, 0.08, -6.9]),
    );
    wingAcross(parts, -7, [side * 3.6, side * 15], 2.4, 0.6);
  }
  // The labs, one each side: narrow by the hub, wide in the middle, narrower at the far end.
  for (const side of [-1, 1]) {
    const at = (distance) => side * (hub + distance);
    const length = 17.9;
    const stretch = (from, to) => (side > 0 ? [at(from), at(to)] : [at(to), at(from)]);
    const radii = (start, end) => (side > 0 ? [start, end] : [end, start]);
    parts.push(tube("white", 0, stretch(0, 1), [1]));
    parts.push(tube("white", 0, stretch(1, 1.4), radii(1, 2.1)));
    parts.push(tube("white", 0, stretch(1.4, 12.2), [2.1]));
    parts.push(tube("white", 0, stretch(12.2, 12.6), radii(2.1, 1.5)));
    parts.push(tube("white", 0, stretch(12.6, length), [1.5]));
    // Two 27 m wings near the far end, ahead and behind, turned to face up.
    const wingAt = at(17);
    const gap = 2;
    parts.push(box("frame", [wingAt - 0.15, -0.15, -gap], [wingAt + 0.15, 0.15, gap]));
    for (const direction of [-1, 1]) {
      wing(parts, wingAt, [direction * gap, direction * (gap + 27)], 2.05, 1.2);
    }
  }
  // Shenzhou at the front: orbital module, the capsule crews ride home in, and service module.
  const shenzhou = front;
  parts.push(tube("white", 2, [shenzhou, shenzhou + 2.8], [1.1]));
  parts.push(tube("body", 2, [shenzhou + 2.8, shenzhou + 5.3], [1.0, 1.3]));
  parts.push(tube("white", 2, [shenzhou + 5.3, shenzhou + 8.3], [1.4]));
  for (const side of [-1, 1])
    wingAcross(parts, shenzhou + 6.8, [side * 1.4, side * 8.5], 0.75, 0.3);
  // Tianzhou at the back.
  parts.push(tube("white", 2, [back - 10.6, back], [1.675]));
  for (const side of [-1, 1]) wingAcross(parts, back - 8.6, [side * 1.7, side * 7.5], 0.85, 0.3);
  return parts;
}

const shapes = [
  { name: "starlink-v2-mini", parts: starlinkV2Mini() },
  { name: "oneweb", parts: oneweb() },
  { name: "tiangong", parts: tiangong() },
];

/** A tube's side and ends, with smooth sides and flat ends. */
function tubeGeometry({ axis, from, to, startRadius, endRadius, centre }) {
  const SIDES = 32;
  const positions = [];
  const normals = [];
  const indices = [];
  const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
  const point = (along, radius, angle) => {
    const p = [...centre];
    p[axis] += along;
    p[u] += radius * Math.cos(angle);
    p[v] += radius * Math.sin(angle);
    return p;
  };
  // Sloping sides lean their normals along the axis.
  const slope = (startRadius - endRadius) / (to - from);
  for (let side = 0; side <= SIDES; side++) {
    const angle = (side / SIDES) * Math.PI * 2;
    for (const [along, radius] of [
      [from, startRadius],
      [to, endRadius],
    ]) {
      positions.push(...point(along, radius, angle));
      const normal = [0, 0, 0];
      normal[axis] = slope;
      normal[u] = Math.cos(angle);
      normal[v] = Math.sin(angle);
      const length = Math.hypot(...normal);
      normals.push(...normal.map((n) => n / length));
    }
    if (side < SIDES) {
      const a = side * 2;
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  for (const [along, radius, sign] of [
    [from, startRadius, -1],
    [to, endRadius, 1],
  ]) {
    const middle = positions.length / 3;
    positions.push(...point(along, 0, 0));
    const normal = [0, 0, 0];
    normal[axis] = sign;
    normals.push(...normal);
    for (let side = 0; side <= SIDES; side++) {
      positions.push(...point(along, radius, (side / SIDES) * Math.PI * 2));
      normals.push(...normal);
      if (side < SIDES) {
        const a = middle + 1 + side;
        if (sign > 0) indices.push(middle, a, a + 1);
        else indices.push(middle, a + 1, a);
      }
    }
  }
  return { positions, normals, indices };
}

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

/** Whether two boxes share any space, more than touching. */
const overlap = (one, other) =>
  [0, 1, 2].every(
    (axis) => one.min[axis] < other.max[axis] - 1e-6 && other.min[axis] < one.max[axis] - 1e-6,
  );

// Solar cells never cross each other, which is easy to get wrong when moving wings about.
for (const { name, parts } of shapes) {
  const cells = parts.filter(({ finish }) => finish === "cells" || finish === "wingCells");
  cells.forEach((one, index) => {
    for (const other of cells.slice(index + 1)) {
      if (overlap(one, other))
        throw new Error(`${name}: solar cells overlap at ${one.min} and ${other.min}`);
    }
  });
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
      const { positions, normals, indices } = part.tube
        ? tubeGeometry(part.tube)
        : boxGeometry(part);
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
