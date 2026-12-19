/**
 * Puts a printed label on a round product model (can, bottle, jar, tube) by writing a new .glb: the FBX geometry is
 * baked into metres, the body is found (the mesh that is tallest), the straight wall of the body (where it is
 * widest) gets the label image wrapped around it with cylindrical coordinates, and the rest stays metal. After
 * Effects 27.0 cannot change the materials of an imported model by script (the material override API is only in the
 * 27.1 beta), so the label has to be in the file.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { FbxNode, parseBinaryFbx } from "./fbx-inspect.js";
import { imageSize } from "./glb-inspect.js";

export interface LabelOptions {
  modelPath: string;
  labelPath: string;
  outPath: string;
  /** Name (or part of it) of the mesh that gets the label; default: the tallest mesh. */
  meshName?: string;
  /** Label band as fractions of the body height from the bottom, e.g. [0.12, 0.86]; default: the straight wall. */
  band?: [number, number];
  /** Direction the middle of the label faces (+z faces the After Effects camera of a new comp; live 19/12/2026). */
  front?: "-z" | "+z" | "-x" | "+x";
  /** Wrap direction: flip when the text reads mirrored. */
  mirror?: boolean;
  labelMetallic?: number;
  labelRoughness?: number;
  metalColor?: string;
  metalRoughness?: number;
}

export interface LabelReport {
  outPath: string;
  bodyMesh: string;
  meshes: string[];
  metresPerUnit: number;
  heightMetres: number;
  radiusMetres: number;
  band: { bottom: number; top: number; fromBottom: [number, number] };
  circumferenceMetres: number;
  /** Width / height the label art should have so it is not stretched. */
  labelAspect: number;
  labelPixels?: { width: number; height: number };
  suggestedPixels: { width: number; height: number };
  triangles: { label: number; metal: number };
  warnings: string[];
}

type V3 = [number, number, number];
type M4 = number[]; // column-major 4x4

const ident = (): M4 => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function mul(a: M4, b: M4): M4 {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
}
function trs(t: V3, rDeg: V3, s: V3): M4 {
  const [x, y, z] = rDeg.map((d) => (d * Math.PI) / 180);
  const rx: M4 = [1, 0, 0, 0, 0, Math.cos(x), Math.sin(x), 0, 0, -Math.sin(x), Math.cos(x), 0, 0, 0, 0, 1];
  const ry: M4 = [Math.cos(y), 0, -Math.sin(y), 0, 0, 1, 0, 0, Math.sin(y), 0, Math.cos(y), 0, 0, 0, 0, 1];
  const rz: M4 = [Math.cos(z), Math.sin(z), 0, 0, -Math.sin(z), Math.cos(z), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const sc: M4 = [s[0], 0, 0, 0, 0, s[1], 0, 0, 0, 0, s[2], 0, 0, 0, 0, 1];
  const tr: M4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, t[0], t[1], t[2], 1];
  // FBX default rotation order XYZ: x first, then y, then z.
  return mul(tr, mul(rz, mul(ry, mul(rx, sc))));
}
const apply = (m: M4, v: V3, w = 1): V3 => [
  m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12] * w,
  m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13] * w,
  m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14] * w
];

function prop70(model: FbxNode, key: string): number[] | undefined {
  const p = model.children.find((c) => c.name === "Properties70")?.children.find((c) => c.name === "P" && c.props[0] === key);
  if (!p) return undefined;
  return p.props.slice(4).map(Number);
}

const nodeId = (n: FbxNode) => Number(n.props[0]);
const nodeName = (n: FbxNode) => String(n.props[1] ?? "").split("\u0000")[0];

interface Mesh {
  name: string;
  tris: Array<{ p: [V3, V3, V3]; n: [V3, V3, V3] }>;
}

function readFbxMeshes(file: string, warnings: string[]): { meshes: Mesh[]; metresPerUnit: number } {
  const buf = fs.readFileSync(file);
  const { nodes } = parseBinaryFbx(buf, new Set(["Vertices", "PolygonVertexIndex", "Normals", "NormalsIndex"]));
  const gs = nodes.find((n) => n.name === "GlobalSettings")?.children.find((c) => c.name === "Properties70");
  const usf = Number(gs?.children.find((c) => c.name === "P" && c.props[0] === "UnitScaleFactor")?.props.slice(-1)[0] ?? 1) || 1;
  const up = gs?.children.find((c) => c.name === "P" && c.props[0] === "UpAxis")?.props.slice(-1)[0];
  if (up !== undefined && up !== 1) warnings.push("The FBX is not Y-up: the label wraps around the Y axis, check the result.");
  const objects = nodes.find((n) => n.name === "Objects")?.children ?? [];
  const conns = (nodes.find((n) => n.name === "Connections")?.children ?? []).filter((c) => c.props[0] === "OO").map((c) => [Number(c.props[1]), Number(c.props[2])]);
  const byId = new Map(objects.map((o) => [nodeId(o), o]));
  const parentOf = (id: number) => conns.find(([c, p]) => c === id && byId.get(p)?.name === "Model")?.[1];
  const localOf = (m: FbxNode): M4 => {
    for (const k of ["PreRotation", "PostRotation", "RotationPivot", "ScalingPivot", "RotationOffset", "ScalingOffset"]) {
      const v = prop70(m, k);
      if (v && v.some((x) => Math.abs(x) > 1e-6)) warnings.push(`'${nodeName(m)}' has ${k}: ignored, check the placement.`);
    }
    return trs((prop70(m, "Lcl Translation") ?? [0, 0, 0]) as V3, (prop70(m, "Lcl Rotation") ?? [0, 0, 0]) as V3, (prop70(m, "Lcl Scaling") ?? [1, 1, 1]) as V3);
  };
  const worldOf = (m: FbxNode): M4 => {
    let w = localOf(m);
    let pid = parentOf(nodeId(m));
    let guard = 0;
    while (pid !== undefined && guard++ < 32) {
      const p = byId.get(pid)!;
      w = mul(localOf(p), w);
      pid = parentOf(pid);
    }
    return w;
  };
  const s = usf / 100;
  const meshes: Mesh[] = [];
  for (const g of objects.filter((o) => o.name === "Geometry" && o.props[2] === "Mesh")) {
    const modelId = conns.find(([c, p]) => c === nodeId(g) && byId.get(p)?.name === "Model")?.[1];
    const model = modelId !== undefined ? byId.get(modelId) : undefined;
    const world = model ? worldOf(model) : ident();
    const geoT = model ? ((prop70(model, "GeometricTranslation") ?? [0, 0, 0]) as V3) : ([0, 0, 0] as V3);
    const v = (g.children.find((c) => c.name === "Vertices")?.props[0] as number[]) ?? [];
    const idx = (g.children.find((c) => c.name === "PolygonVertexIndex")?.props[0] as number[]) ?? [];
    const ln = g.children.find((c) => c.name === "LayerElementNormal");
    const normals = ln?.children.find((c) => c.name === "Normals")?.props[0] as number[] | undefined;
    const nIdx = ln?.children.find((c) => c.name === "NormalsIndex")?.props[0] as number[] | undefined;
    const mapping = String(ln?.children.find((c) => c.name === "MappingInformationType")?.props[0] ?? "");
    const pos = (i: number): V3 => {
      const p = apply(world, [v[i * 3] + geoT[0], v[i * 3 + 1] + geoT[1], v[i * 3 + 2] + geoT[2]]);
      return [p[0] * s, p[1] * s, p[2] * s];
    };
    const nrm = (vi: number, pvi: number): V3 | undefined => {
      if (!normals) return undefined;
      let k = mapping === "ByPolygonVertex" ? pvi : vi;
      if (nIdx) k = nIdx[k];
      const n = apply(world, [normals[k * 3], normals[k * 3 + 1], normals[k * 3 + 2]], 0);
      const l = Math.hypot(n[0], n[1], n[2]) || 1;
      return [n[0] / l, n[1] / l, n[2] / l];
    };
    const mesh: Mesh = { name: model ? nodeName(model) : nodeName(g), tris: [] };
    let poly: Array<{ vi: number; pvi: number }> = [];
    for (let pvi = 0; pvi < idx.length; pvi++) {
      const raw = idx[pvi];
      const vi = raw < 0 ? -raw - 1 : raw;
      poly.push({ vi, pvi });
      if (raw < 0) {
        for (let k = 1; k + 1 < poly.length; k++) {
          const c = [poly[0], poly[k], poly[k + 1]];
          const p = c.map((q) => pos(q.vi)) as [V3, V3, V3];
          const fn = faceNormal(p);
          const n = c.map((q) => nrm(q.vi, q.pvi) ?? fn) as [V3, V3, V3];
          mesh.tris.push({ p, n });
        }
        poly = [];
      }
    }
    meshes.push(mesh);
  }
  return { meshes, metresPerUnit: s };
}

function faceNormal(p: [V3, V3, V3]): V3 {
  const a: V3 = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]];
  const b: V3 = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]];
  const n: V3 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const l = Math.hypot(...n) || 1;
  return [n[0] / l, n[1] / l, n[2] / l];
}

function hexRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  // glTF colour factors are linear: undo sRGB.
  const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return [0, 2, 4].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255)) as [number, number, number];
}

export function wrapLabelOnModel(o: LabelOptions): LabelReport {
  const warnings: string[] = [];
  if (!/\.fbx$/i.test(o.modelPath)) throw new Error("The model must be a binary .fbx (glTF input is not supported yet).");
  if (!fs.existsSync(o.labelPath)) throw new Error(`Label image not found: ${o.labelPath}`);
  const img = fs.readFileSync(o.labelPath);
  const mime = img.readUInt32BE(0) === 0x89504e47 ? "image/png" : img[0] === 0xff && img[1] === 0xd8 ? "image/jpeg" : "";
  if (!mime) throw new Error("The label must be a PNG or JPEG.");
  const { meshes, metresPerUnit } = readFbxMeshes(o.modelPath, warnings);
  if (!meshes.length) throw new Error("No mesh in the FBX.");
  const extent = (m: Mesh) => {
    let lo = Infinity, hi = -Infinity;
    for (const t of m.tris) for (const p of t.p) {
      lo = Math.min(lo, p[1]);
      hi = Math.max(hi, p[1]);
    }
    return hi - lo;
  };
  const body = o.meshName
    ? meshes.find((m) => m.name.toLowerCase().includes(o.meshName!.toLowerCase()))
    : [...meshes].sort((a, b) => extent(b) - extent(a))[0];
  if (!body) throw new Error(`No mesh named like '${o.meshName}'. Meshes: ${meshes.map((m) => m.name).join(", ")}`);
  // Axis and radius of the body.
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const t of body.tris) for (const p of t.p) {
    minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]);
    minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]);
    minZ = Math.min(minZ, p[2]); maxZ = Math.max(maxZ, p[2]);
  }
  const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
  const rOf = (p: V3) => Math.hypot(p[0] - cx, p[2] - cz);
  let maxR = 0;
  for (const t of body.tris) for (const p of t.p) maxR = Math.max(maxR, rOf(p));
  let bandLo: number, bandHi: number;
  if (o.band) {
    bandLo = minY + o.band[0] * (maxY - minY);
    bandHi = minY + o.band[1] * (maxY - minY);
  } else {
    bandLo = Infinity;
    bandHi = -Infinity;
    for (const t of body.tris) for (const p of t.p) {
      if (rOf(p) >= maxR * 0.985) {
        bandLo = Math.min(bandLo, p[1]);
        bandHi = Math.max(bandHi, p[1]);
      }
    }
    if (!(bandHi > bandLo)) throw new Error("Could not find a straight wall on the body: pass band.");
  }
  const front = o.front ?? "+z";
  const baseAngle = { "-z": Math.PI, "+z": 0, "+x": Math.PI / 2, "-x": -Math.PI / 2 }[front];
  const dir = o.mirror ? -1 : 1;
  const uvOf = (p: V3): [number, number] => {
    let a = Math.atan2(p[0] - cx, p[2] - cz) - baseAngle;
    while (a > Math.PI) a -= 2 * Math.PI;
    while (a < -Math.PI) a += 2 * Math.PI;
    return [0.5 + (dir * a) / (2 * Math.PI), 1 - (p[1] - bandLo) / (bandHi - bandLo)];
  };
  const label: Array<{ p: V3; n: V3; uv: [number, number] }> = [];
  const metal: Array<{ p: V3; n: V3 }> = [];
  for (const m of meshes) {
    for (const t of m.tris) {
      const cyy = (t.p[0][1] + t.p[1][1] + t.p[2][1]) / 3;
      const onWall = m === body && cyy >= bandLo && cyy <= bandHi && t.p.every((p) => rOf(p) >= maxR * 0.9);
      if (onWall) {
        const uvs = t.p.map(uvOf);
        const us = uvs.map((u) => u[0]);
        if (Math.max(...us) - Math.min(...us) > 0.5) for (const u of uvs) if (u[0] < 0.5) u[0] += 1;
        for (let k = 0; k < 3; k++) label.push({ p: t.p[k], n: t.n[k], uv: [uvs[k][0], Math.min(1, Math.max(0, uvs[k][1]))] });
      } else {
        for (let k = 0; k < 3; k++) metal.push({ p: t.p[k], n: t.n[k] });
      }
    }
  }
  const height = maxY - minY;
  const circumference = 2 * Math.PI * maxR;
  const aspect = circumference / (bandHi - bandLo);
  const imgSize = imageSize(img);
  if (imgSize) {
    const a = imgSize.width / imgSize.height;
    if (Math.abs(a - aspect) / aspect > 0.08) warnings.push(`The label is ${imgSize.width}x${imgSize.height} (${a.toFixed(2)}:1) but the wall needs ${aspect.toFixed(2)}:1: it will look ${a > aspect ? "squeezed" : "stretched"} sideways.`);
  }
  writeGlb(o.outPath, label, metal, img, mime, o);
  return {
    outPath: o.outPath,
    bodyMesh: body.name,
    meshes: meshes.map((m) => m.name),
    metresPerUnit,
    heightMetres: +height.toFixed(4),
    radiusMetres: +maxR.toFixed(4),
    band: { bottom: +bandLo.toFixed(4), top: +bandHi.toFixed(4), fromBottom: [+((bandLo - minY) / height).toFixed(3), +((bandHi - minY) / height).toFixed(3)] },
    circumferenceMetres: +circumference.toFixed(4),
    labelAspect: +aspect.toFixed(3),
    labelPixels: imgSize,
    suggestedPixels: { width: 4096, height: Math.round(4096 / aspect) },
    triangles: { label: label.length / 3, metal: metal.length / 3 },
    warnings
  };
}

function writeGlb(
  out: string,
  label: Array<{ p: V3; n: V3; uv: [number, number] }>,
  metal: Array<{ p: V3; n: V3 }>,
  img: Buffer,
  mime: string,
  o: LabelOptions
): void {
  const chunks: Buffer[] = [];
  let offset = 0;
  const views: Array<{ buffer: number; byteOffset: number; byteLength: number; target?: number }> = [];
  const accessors: Array<Record<string, unknown>> = [];
  const pushView = (b: Buffer, target?: number) => {
    const pad = (4 - (b.length % 4)) % 4;
    views.push({ buffer: 0, byteOffset: offset, byteLength: b.length, ...(target ? { target } : {}) });
    chunks.push(b, Buffer.alloc(pad));
    offset += b.length + pad;
    return views.length - 1;
  };
  const vec = (arr: number[][], type: "VEC3" | "VEC2", withBounds: boolean) => {
    const n = type === "VEC3" ? 3 : 2;
    const b = Buffer.alloc(arr.length * n * 4);
    const min = new Array(n).fill(Infinity), max = new Array(n).fill(-Infinity);
    arr.forEach((v, i) => v.forEach((x, k) => {
      b.writeFloatLE(x, (i * n + k) * 4);
      min[k] = Math.min(min[k], x);
      max[k] = Math.max(max[k], x);
    }));
    const view = pushView(b, 34962);
    accessors.push({ bufferView: view, componentType: 5126, count: arr.length, type, ...(withBounds ? { min, max } : {}) });
    return accessors.length - 1;
  };
  const prims: Array<Record<string, unknown>> = [];
  if (label.length) {
    prims.push({
      attributes: { POSITION: vec(label.map((x) => x.p), "VEC3", true), NORMAL: vec(label.map((x) => x.n), "VEC3", false), TEXCOORD_0: vec(label.map((x) => x.uv), "VEC2", false) },
      material: 0
    });
  }
  if (metal.length) {
    prims.push({ attributes: { POSITION: vec(metal.map((x) => x.p), "VEC3", true), NORMAL: vec(metal.map((x) => x.n), "VEC3", false) }, material: 1 });
  }
  const imgView = pushView(img);
  const json = {
    asset: { version: "2.0", generator: "JR Adobe MCP label wrap" },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ name: path.basename(out, ".glb"), mesh: 0 }],
    meshes: [{ name: "produto", primitives: prims }],
    materials: [
      { name: "rotulo", pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: o.labelMetallic ?? 0.35, roughnessFactor: o.labelRoughness ?? 0.32 } },
      { name: "metal", pbrMetallicRoughness: { baseColorFactor: [...hexRgb(o.metalColor ?? "#C8CBD1"), 1], metallicFactor: 1, roughnessFactor: o.metalRoughness ?? 0.22 } }
    ],
    textures: [{ sampler: 0, source: 0 }],
    samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 33071 }],
    images: [{ bufferView: imgView, mimeType: mime, name: path.basename(o.labelPath) }],
    buffers: [{ byteLength: offset }],
    bufferViews: views,
    accessors
  };
  let js = Buffer.from(JSON.stringify(json), "utf8");
  js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 0x20)]);
  const bin = Buffer.concat(chunks);
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(12 + 8 + js.length + 8 + bin.length, 8);
  const jh = Buffer.alloc(8);
  jh.writeUInt32LE(js.length, 0);
  jh.writeUInt32LE(0x4e4f534a, 4);
  const bh = Buffer.alloc(8);
  bh.writeUInt32LE(bin.length, 0);
  bh.writeUInt32LE(0x004e4942, 4);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.concat([header, jh, js, bh, bin]));
}
