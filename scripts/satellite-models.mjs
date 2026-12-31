// Builds the satellite models from NASA's: fewer triangles, smaller pictures, at their real size in
// metres, and with the parts that follow the Sun still able to turn.
// Usage: pnpm satellite-models [folder of already downloaded copies, named as below, such as station.glb]
//   [the only models to build, with commas between: station,hubble]
//
// Only needed to change how the models look: the results are committed.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { getBounds, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import {
  dedup,
  joinPrimitives,
  meshopt,
  prune,
  simplify,
  textureCompress,
  transformMesh,
  weld,
} from "@gltf-transform/functions";
import draco3d from "draco3d";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";

const OUTPUT = fileURLToPath(new URL("../apps/web/public/models/", import.meta.url));

/**
 * Both come out with y away from what they face and z ahead: the way the station flies, or the way
 * Hubble looks. Joints are matched from the innermost out, and each keeps the name of its match.
 */
const STATION = {
  source:
    "https://raw.githubusercontent.com/nasa/NASA-3D-Resources/master/3D%20Models/" +
    "International%20Space%20Station%20(ISS)%20(D)%20(IGOAL)/International%20Space%20Station%20(ISS).glb",
  // In tens of metres, flying towards -x, and a mirror image: the lettering reads backwards.
  toMetres: [0, 0, -10, 0, 0, 10, 0, 0, -10, 0, 0, 0, 0, 0, 0, 1],
  skip: /handrail|connect|sticker|GITAI/i,
  // The file's own picture is out of place on these, which left them brown.
  plain: { nodes: /^[SP]1_Radiator$/, material: "MLI.Generic" },
  fine: /Details/,
  // Joints of the robot arms and mounts of the solar wings: without them there are gaps.
  linking: /^(SSRMS_SH_LEE|SH[RYP]|ELP|WR[PYR]|SPDM_Arm)|Array_Details_Misc$/,
  smallestLinking: 0.4,
};

const NASA = "https://raw.githubusercontent.com/nasa/NASA-3D-Resources/master/3D%20Models/";

/** How each of the smaller satellites is turned and sized: y away from Earth or the sky it watches, z ahead. */
const turned = (x, y, z, scale = 1) => [
  ...x.map((value) => value * scale),
  0,
  ...y.map((value) => value * scale),
  0,
  ...z.map((value) => value * scale),
  0,
  0,
  0,
  0,
  1,
];
const [X, Y, Z] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
const minus = (way) => way.map((value) => -value);
// Each says where the file's own x, y and z go.
const shapes = {
  // Instruments underneath, and the solar panel out to one side.
  aqua: { toMetres: turned(Z, X, Y) },
  aura: { toMetres: turned(Z, X, Y) },
  // Its big telescope looks up, at the sky. In quarters of a metre. Each solar cell is a part of its
  // own, about 0.2 m across, so only smaller ones go.
  fermi: { toMetres: turned(X, Y, Z, 0.25), triangles: Infinity, error: 0.0005, smallest: 0.04 },
  // Its laser telescope looks down.
  "icesat-2": { toMetres: turned(Z, minus(Y), X) },
  "landsat-8": { toMetres: turned(Z, minus(Y), X), triangles: 50_000, error: 0.01, smallest: 0.15 },
  "sentinel-6": { toMetres: turned(Z, Y, minus(X)) },
  // Scaled so that its body is its real 2.1 m.
  "oco-2": { toMetres: turned(minus(Z), Y, X, 0.163) },
  "suomi-npp": { toMetres: turned(Y, Z, X) },
  // Its telescopes look up, at the Sun. 6.25 m across.
  sdo: { toMetres: turned(X, Y, Z, 6.25 / 37) },
  // Scaled so that its body is its real 4 m tall. Its solar panels come out longer than they are.
  // The file's own shading is streaky and dark, so it's worked out again from the faces.
  hinode: { toMetres: turned(X, Y, Z, 4 / 52.5), facets: /./ },
  // Spinning, with this end towards the north. Its body is really 3.5 m across; the wire booms that
  // reach 60 m out are drawn short.
  mms: { toMetres: turned(X, Y, Z, 2), triangles: 60_000, error: 0.01, smallest: 0.1 },
  // Its body is really 84 cm across, and its wire booms are drawn short too.
  themis: { toMetres: turned(X, Y, Z, 1.15) },
  // Jason-2, which Jason-3 copies. Its altimeter dish looks down. 10 m across its solar panels.
  jason: { toMetres: turned(X, minus(Y), minus(Z), 10 / 2.25) },
  // TDRS 1 to 7, 17.4 m across, and TDRS 8 to 13, 21 m across. Their dishes look down, at Earth.
  "tdrs-first": { toMetres: turned(X, minus(Y), minus(Z), 17.4 / 21.12) },
  "tdrs-later": { toMetres: turned(X, minus(Y), minus(Z), 21 / 94.4) },
  // Its rain radar and radiometer look down. One solar wing points down and the other back. 6.5 m
  // from the tip of the lower one to the top of its antenna.
  gpm: { toMetres: turned(X, Y, Z, 6.5 / 268.4), triangles: 60_000, error: 0.03, smallest: 0.1 },
  // Its solar panels face up and its antennas, on the slanted faces, down. 1.6 m across.
  cygnss: { toMetres: turned(X, Z, minus(Y), 1.635 / 1.59) },
  // Around the Moon, y is up from it. LRO's cameras look down at it. 4.27 m across its solar panels.
  lro: { toMetres: turned(minus(Y), Z, minus(X), 4.27 / 32.26) },
  // Out past the Moon, y is towards the Sun instead, or up from the plane of Earth's orbit for Wind.
  // Roman's sunshield and solar panels face the Sun, and it looks along z. 12.8 m tall.
  // The second of NASA's two, which is closer to how it was built.
  roman: { toMetres: turned(minus(Z), Y, X, 12.8 / 411.9) },
  // Its instruments look at the Sun. 9.5 m across its solar panels.
  soho: { toMetres: turned(X, Y, Z, 9.5 / 43.27) },
  // Spinning, with its solar panels towards the Sun. 8.3 m across them.
  ace: { toMetres: turned(X, Y, Z, 8.3 / 921.5) },
  // Spinning on an axis up from the plane of Earth's orbit. Its body is 2.4 m across.
  wind: { toMetres: turned(X, Y, Z, 0.8) },
  // Its solar cells and the cup that catches the solar wind face the Sun, and its camera looks back
  // at Earth from the other side. About 7 m across.
  dscovr: { toMetres: turned(X, minus(Z), Y, 7 / 266.4) },
  // Its solar cells face the Sun, and its four cameras look the other way. 3.9 m across its solar
  // panels. The foil on its body and camera hood is silver.
  tess: {
    toMetres: turned(X, minus(Y), minus(Z), 3.9 / 7.39),
    wrinkled: { materials: /^(reflector|foil_silver)$/, colour: [0.55, 0.56, 0.58] },
  },
};

const models = [
  {
    ...STATION,
    name: "station",
    joint: /^(PORT|STBD)_(ALPHA|BETA)_ROT(_\w+)?$/,
    smallest: 1.2,
    smallestFine: 3,
    triangles: 140_000,
    error: 0.03,
    pictures: 512,
  },
  {
    ...STATION,
    // For its story, where it's put together piece by piece. Seen from further away, so plainer.
    name: "station-parts",
    copy: "station",
    joint: new RegExp(
      "^(Zarya_FGB|Zvezda_SM|Node[123]|PMA[123]|IDA[23]|Z1|Truss_[PS]\\d|USLab|Airlock|Columbus|" +
        "SSRMS_Base|SPDM_LEE_Base|MT_Location|JEM_(PS|PM|EF)|MRM[12]|ELC_[1-4]|ESP[123]|Cupola|PMM|" +
        "AMS|BEAM|Bishop_Airlock|MLM|Russian_RSNode_DockingModule)$",
    ),
    // Side by side, so each can be moved without the others.
    flat: true,
    smallest: 1.8,
    smallestFine: 4,
    triangles: 70_000,
    error: 0.05,
    pictures: 256,
  },
  {
    name: "hubble",
    source: "https://assets.science.nasa.gov/content/dam/science/psd/solar/2023/09/h/Hubble.glb",
    // Looking along y, with the side that its door opens towards facing -z.
    toMetres: [1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1],
    skip: /^$/,
    // The logo, and glass that hides what's behind it.
    skipMaterial: /NASA_logo|transparent/,
    // The solar panels are only apart from the rest by being further out.
    split: { name: "PANELS", isIn: (x) => Math.abs(x) > 2.5 },
    foil: true,
    smallest: 0,
    triangles: Infinity,
    error: 0.0002,
    pictures: 512,
  },
  {
    name: "chandra",
    source:
      "https://raw.githubusercontent.com/nasa/NASA-3D-Resources/master/3D%20Models/" +
      "Chandra%20X-ray%20Observatory/Chandra%20X-ray%20Observatory.glb",
    // Already in metres, looking towards -x, with its solar panels along z.
    toMetres: [0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1],
    // A box around the whole thing, with nothing to draw it with.
    skip: /^_root$/,
    foil: true,
    smallest: 0,
    triangles: Infinity,
    error: 0.0002,
    pictures: 512,
  },
  ...[
    ["aqua", "Aqua (B)/Aqua (B)"],
    ["aura", "Aura (B)/Aura (B)"],
    [
      "fermi",
      "Fermi Gamma-ray Large Area Space Telescope/Fermi Gamma-ray Large Area Space Telescope",
    ],
    [
      "icesat-2",
      "Ice, Clouds, and Land Elevation Satellite-2 (ICESat-2) (B)/Ice, Clouds, and Land Elevation Satellite-2 (ICESat-2) (B)",
    ],
    [
      "sentinel-6",
      "Jason Continuity of Service (Sentinel-6)/Jason Continuity of Service (Sentinel-6)",
    ],
    ["landsat-8", "Landsat 8/Landsat 8"],
    ["oco-2", "Orbiting Carbon Observatory (OCO) 2/Orbiting Carbon Observatory (OCO) 2"],
    [
      "suomi-npp",
      "Suomi National Polar-orbiting Partnership (Suomi NPP)/Suomi National Polar-orbiting Partnership (Suomi NPP)",
    ],
    ["sdo", "Solar Dynamics Observatory/Solar Dynamics Observatory"],
    ["hinode", "Hinode (Solar-B)/Hinode (Solar-B)"],
    ["mms", "Magnetospheric Multiscale (MMS) (B)/Magnetospheric Multiscale (MMS) (B)"],
    [
      "themis",
      "Time History of Events and Macroscale Interactions During Substorms (THEMIS)/Time History of Events and Macroscale Interactions During Substorms (THEMIS)",
    ],
    [
      "jason",
      "Ocean Surface Topography Mission (OSTM Jason-2)/Ocean Surface Topography Mission (OSTM Jason-2)",
    ],
    [
      "tdrs-first",
      "Tracking and Data Relay Satellites (TDRS) (B)/Tracking and Data Relay Satellites (TDRS) (B)",
    ],
    [
      "tdrs-later",
      "Tracking and Data Relay Satellites (TRDS) (E)/Tracking and Data Relay Satellites (TRDS) (E)",
    ],
    ["gpm", "Global Precipitation Measurement/Global Precipitation Measurement"],
    [
      "cygnss",
      "Cyclone Global Navigation Satellite System (CYGNSS)/Cyclone Global Navigation Satellite System (CYGNSS)",
    ],
    ["roman", "Nancy Grace Roman Space Telescope (B)/Nancy Grace Roman Space Telescope (B)"],
    ["lro", "Lunar Reconnaissance Orbiter (A)/Lunar Reconnaissance Orbiter (A)"],
    [
      "tess",
      "Transiting Exoplanet Survey Satellite (TESS) (B)/Transiting Exoplanet Survey Satellite (TESS) (B)",
    ],
    ["soho", "Solar and Heliospheric Observatory/Solar and Heliospheric Observatory"],
    ["ace", "Advanced Composition Explorer/Advanced Composition Explorer"],
    ["wind", "Wind/Wind"],
    [
      "dscovr",
      "Deep Space Climate Observatory (DSCOVR) (Triana)/Deep Space Climate Observatory (DSCOVR) (Triana)",
    ],
  ].map(([name, path]) => ({
    name,
    source: `${NASA}${encodeURI(path)}.glb`,
    toMetres: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    skip: /(?!)/,
    smallest: 0,
    triangles: 60_000,
    error: 0.001,
    pictures: 512,
    centre: true,
    ...shapes[name],
  })),
];

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "draco3d.decoder": await draco3d.createDecoderModule(),
  "meshopt.decoder": MeshoptDecoder,
  "meshopt.encoder": MeshoptEncoder,
});

async function read({ name, copy = name, source }) {
  if (process.argv[2]) return readFile(join(process.argv[2], `${copy}.glb`));
  const response = await fetch(source);
  if (!response.ok) throw new Error(`${source} answered ${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
}

/** Multiplies two matrices stored column by column. */
const times = (a, b) =>
  Array.from({ length: 16 }, (_, i) =>
    [0, 1, 2, 3].reduce((sum, k) => sum + a[(i % 4) + k * 4] * b[k + (i - (i % 4))], 0),
  );

const trianglesIn = (primitives) =>
  primitives.reduce((total, primitive) => total + primitive.getIndices().getCount() / 3, 0);

/** Leaves out separate parts smaller than this, in metres, such as bolts. They're most of the triangles. */
function dropSmallParts(primitive, smallest) {
  const positions = primitive.getAttribute("POSITION");
  const corners = primitive.getIndices().getArray();
  const spots = new Map();
  const parents = [];
  const find = (spot) => {
    while (parents[spot] !== spot) spot = parents[spot] = parents[parents[spot]];
    return spot;
  };
  const point = [];
  const spotOf = Array.from({ length: positions.getCount() }, (_, vertex) => {
    const key = positions.getElement(vertex, point).map((value) => value.toFixed(3));
    const spot = spots.get(key.join()) ?? spots.size;
    if (spot === spots.size) {
      spots.set(key.join(), spot);
      parents.push(spot);
    }
    return spot;
  });
  for (let i = 0; i < corners.length; i += 3) {
    const first = find(spotOf[corners[i]]);
    parents[find(spotOf[corners[i + 1]])] = first;
    parents[find(spotOf[corners[i + 2]])] = first;
  }
  const boxes = new Map();
  for (const corner of corners) {
    const part = find(spotOf[corner]);
    const box = boxes.get(part) ?? { low: [1e9, 1e9, 1e9], high: [-1e9, -1e9, -1e9] };
    positions.getElement(corner, point).forEach((value, way) => {
      box.low[way] = Math.min(box.low[way], value);
      box.high[way] = Math.max(box.high[way], value);
    });
    boxes.set(part, box);
  }
  const isKept = (corner) => {
    const { low, high } = boxes.get(find(spotOf[corner]));
    return Math.hypot(...high.map((value, way) => value - low[way])) >= smallest;
  };
  const kept = Array.from(corners).filter((_, i) => isKept(corners[i - (i % 3)]));
  primitive.getIndices().setArray(new Uint32Array(kept));
}

/** Copies a part on its own, with only what's needed and all of it in plain numbers. */
function copyPart(document, part) {
  const buffer = document.getRoot().listBuffers()[0];
  const count = part.getAttribute("POSITION").getCount();
  const copy = document.createPrimitive().setMaterial(part.getMaterial());
  for (const [name, type, size] of [
    ["POSITION", "VEC3", 3],
    ["NORMAL", "VEC3", 3],
    ["TEXCOORD_0", "VEC2", 2],
  ]) {
    const values = new Float32Array(count * size);
    const value = [];
    const old = part.getAttribute(name);
    for (let i = 0; old && i < count; i++) values.set(old.getElement(i, value), i * size);
    const accessor = document.createAccessor().setType(type).setArray(values).setBuffer(buffer);
    copy.setAttribute(name, accessor);
  }
  const corners = part.getIndices()?.getArray() ?? Array.from({ length: count }, (_, i) => i);
  return copy.setIndices(
    document
      .createAccessor()
      .setType("SCALAR")
      .setArray(new Uint32Array(corners))
      .setBuffer(buffer),
  );
}

/** Moves every triangle out this way into parts of their own, and finds the middle of them. */
function takeOut(document, byMaterial, isIn) {
  const taken = [];
  const low = [0, Infinity, Infinity];
  const high = [0, -Infinity, -Infinity];
  for (const parts of byMaterial.values()) {
    for (const part of parts.slice()) {
      const positions = part.getAttribute("POSITION");
      const corners = Array.from(part.getIndices().getArray());
      const xOf = (corner) => positions.getElement(corner, [])[0];
      const isOut = (_, i) => {
        const first = i - (i % 3);
        return isIn((xOf(corners[first]) + xOf(corners[first + 1]) + xOf(corners[first + 2])) / 3);
      };
      const out = corners.filter(isOut);
      if (out.length === 0) continue;
      const copy = copyPart(document, part);
      copy.getIndices().setArray(new Uint32Array(out));
      const kept = corners.filter((corner, i) => !isOut(corner, i));
      part.getIndices().setArray(new Uint32Array(kept));
      taken.push(copy);
      for (const corner of out) {
        const point = positions.getElement(corner, []);
        for (const way of [1, 2]) {
          low[way] = Math.min(low[way], point[way]);
          high[way] = Math.max(high[way], point[way]);
        }
      }
    }
  }
  return { parts: taken, middle: low.map((value, way) => (value + high[way]) / 2) };
}

async function build(model) {
  const document = await io.readBinary(new Uint8Array(await read(model)));
  const root = document.getRoot();
  const scene = root.listScenes()[0];
  for (const extension of root.listExtensionsUsed()) {
    if (extension.extensionName === "KHR_draco_mesh_compression") extension.dispose();
  }
  for (const material of root.listMaterials()) {
    // Some files give a normal map as the colour, which comes out purple.
    if (model.wrinkled?.materials.test(material.getName())) {
      material.setNormalTexture(material.getBaseColorTexture()).setBaseColorTexture(null);
      material.setBaseColorFactor([...model.wrinkled.colour, 1]);
    } else if (!model.foil) material.setNormalTexture(null);
    material.setMetallicRoughnessTexture(null).setOcclusionTexture(null).setEmissiveTexture(null);
    material.setDoubleSided(true);
    if (material.getAlphaMode() === "BLEND") material.setAlphaMode("MASK");
  }

  const plain = root.listMaterials().find((one) => one.getName() === model.plain?.material);

  const jointOf = (node) => {
    for (let above = node; above; above = above.getParentNode()) {
      if (model.joint?.test(above.getName())) return above;
    }
    return undefined;
  };
  const placeOf = (joint) => times(model.toMetres, joint.getWorldMatrix()).slice(12, 15);

  // Everything that moves together, then everything of one material, becomes one part.
  const old = root.listNodes();
  const groups = new Map([[undefined, new Map()]]);
  let before = 0;
  for (const node of old) {
    const parts = node.getMesh()?.listPrimitives() ?? [];
    before += parts.reduce((total, part) => total + (part.getIndices()?.getCount() ?? 0) / 3, 0);
    if (model.skip.test(node.getName())) continue;
    const joint = jointOf(node);
    if (!groups.has(joint)) groups.set(joint, new Map());
    const byMaterial = groups.get(joint);
    const place = joint ? placeOf(joint) : [0, 0, 0];
    const matrix = times(model.toMetres, node.getWorldMatrix());
    place.forEach((value, way) => (matrix[12 + way] -= value));
    const mesh = document.createMesh();
    for (const part of parts) {
      if (model.skipMaterial?.test(part.getMaterial()?.getName() ?? "")) continue;
      const copy = copyPart(document, part);
      if (model.plain?.nodes.test(node.getName())) copy.setMaterial(plain);
      if (model.facets?.test(part.getMaterial()?.getName() ?? ""))
        copy.setAttribute("NORMAL", null);
      mesh.addPrimitive(copy);
    }
    transformMesh(mesh, matrix);
    for (const part of mesh.listPrimitives()) {
      const name = node.getName();
      if (model.linking?.test(name)) dropSmallParts(part, model.smallestLinking);
      else dropSmallParts(part, model.fine?.test(name) ? model.smallestFine : model.smallest);
      if (part.getIndices().getCount() === 0) continue;
      const material = part.getMaterial();
      byMaterial.set(material, [...(byMaterial.get(material) ?? []), part]);
    }
    mesh.dispose();
  }
  // Making the file smaller moves nodes that have a shape, so what turns is an empty one around it.
  const hold = (name, mesh) =>
    document.createNode(name).addChild(document.createNode(`${name}_SHAPE`).setMesh(mesh));
  const splitOff = model.split && takeOut(document, groups.get(undefined), model.split.isIn);
  const nodes = new Map();
  for (const [joint, byMaterial] of groups) {
    const mesh = document.createMesh();
    for (const [material, parts] of byMaterial) {
      const part = parts.length > 1 ? joinPrimitives(parts) : parts[0];
      mesh.addPrimitive(part.setMaterial(material));
    }
    nodes.set(joint, hold(joint?.getName() ?? "body", mesh));
  }
  for (const [joint, node] of nodes) {
    const above = joint && !model.flat && jointOf(joint.getParentNode());
    const from = above ? placeOf(above) : [0, 0, 0];
    if (joint) node.setTranslation(placeOf(joint).map((value, way) => value - from[way]));
    (nodes.get(above) && above ? nodes.get(above) : scene).addChild(node);
  }
  if (splitOff) {
    const mesh = document.createMesh();
    for (const part of splitOff.parts) mesh.addPrimitive(part);
    const { middle } = splitOff;
    transformMesh(mesh, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...middle.map((value) => -value), 1]);
    scene.addChild(hold(model.split.name, mesh).setTranslation(middle));
  }
  for (const node of old) node.dispose();
  if (model.centre) {
    const { min, max } = getBounds(scene);
    const middle = min.map((value, way) => (value + max[way]) / 2);
    for (const node of scene.listChildren()) {
      node.setTranslation(node.getTranslation().map((value, way) => value - middle[way]));
    }
  }

  const all = () => root.listMeshes().flatMap((mesh) => mesh.listPrimitives());
  await document.transform(prune(), dedup(), weld());
  const ratio = Math.min(1, model.triangles / trianglesIn(all()));
  await document.transform(
    simplify({ simplifier: MeshoptSimplifier, ratio, error: model.error }),
    prune(),
    textureCompress({
      encoder: sharp,
      targetFormat: "webp",
      resize: [model.pictures, model.pictures],
      quality: 80,
    }),
  );
  const { min, max } = getBounds(scene);
  const after = trianglesIn(all());
  const parts = all().length;
  await document.transform(meshopt({ encoder: MeshoptEncoder, level: "high" }));
  const result = await io.writeBinary(document);
  await mkdir(OUTPUT, { recursive: true });
  await writeFile(join(OUTPUT, `${model.name}.glb`), result);
  const size = max.map((value, way) => (value - min[way]).toFixed(1)).join(" × ");
  for (const node of root.listNodes()) {
    const place = node.getTranslation().map((value) => value.toFixed(2));
    if (!node.getMesh() && node.getName() !== "body")
      console.log(`  ${node.getName()} turns about ${place.join(", ")}`);
  }
  console.log(
    `${model.name}: ${Math.round(before)} triangles down to ${Math.round(after)} in ${parts} parts, ` +
      `${Math.round(result.length / 1024)} KB, ${size} m`,
  );
}

for (const model of models) {
  if (!process.argv[3] || process.argv[3].split(",").includes(model.name)) await build(model);
}
