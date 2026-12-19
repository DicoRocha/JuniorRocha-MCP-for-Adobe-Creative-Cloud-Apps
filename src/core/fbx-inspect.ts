/**
 * Reads an FBX model (binary 7.x, or ASCII) without After Effects: unit scale, up axis, meshes, polygons, vertices,
 * size, materials, textures (embedded or linked, and whether linked files exist), animation stacks and skinning.
 * After Effects 25.2+ imports FBX; the unit scale decides how big the model draws (an FBX in centimetres draws
 * 100x smaller than one in metres), so ae_scene_3d uses `metresPerUnit` to size it.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

export interface FbxNode {
  name: string;
  props: unknown[];
  children: FbxNode[];
}

export interface FbxReport {
  file: string;
  format: "fbx";
  encoding: "binary" | "ascii";
  version?: number;
  bytes: number;
  creator?: string;
  unitScaleFactor: number;
  /** Metres per model unit: UnitScaleFactor (centimetres per unit) / 100. */
  metresPerUnit: number;
  upAxis?: "X" | "Y" | "Z";
  meshes: number;
  polygons: number;
  vertices: number;
  models: number;
  materials: string[];
  textures: Array<{ name: string; file?: string; embedded: boolean; found?: boolean }>;
  animations: string[];
  skinned: boolean;
  cameras: number;
  lights: number;
  /** Bounds of all mesh vertices, model units, node transforms not applied. */
  size?: { x: number; y: number; z: number; units: string };
  sizeMetres?: { x: number; y: number; z: number };
  warnings: string[];
}

const MAGIC = "Kaydara FBX Binary  \u0000";

function readProps(buf: Buffer, at: number, count: number, wantArrays: boolean): { props: unknown[]; end: number } {
  const props: unknown[] = [];
  let p = at;
  for (let i = 0; i < count; i++) {
    const t = String.fromCharCode(buf[p]);
    p += 1;
    switch (t) {
      case "Y":
        props.push(buf.readInt16LE(p));
        p += 2;
        break;
      case "C":
        props.push(buf[p] !== 0);
        p += 1;
        break;
      case "I":
        props.push(buf.readInt32LE(p));
        p += 4;
        break;
      case "F":
        props.push(buf.readFloatLE(p));
        p += 4;
        break;
      case "D":
        props.push(buf.readDoubleLE(p));
        p += 8;
        break;
      case "L":
        props.push(Number(buf.readBigInt64LE(p)));
        p += 8;
        break;
      case "S":
      case "R": {
        const len = buf.readUInt32LE(p);
        p += 4;
        props.push(t === "S" ? buf.toString("utf8", p, p + len) : { rawBytes: len });
        p += len;
        break;
      }
      case "f":
      case "d":
      case "l":
      case "i":
      case "b": {
        const n = buf.readUInt32LE(p);
        const enc = buf.readUInt32LE(p + 4);
        const clen = buf.readUInt32LE(p + 8);
        p += 12;
        if (!wantArrays) {
          props.push({ arrayLength: n });
        } else {
          const raw = enc === 1 ? zlib.inflateSync(buf.subarray(p, p + clen)) : buf.subarray(p, p + clen);
          const size = t === "d" || t === "l" ? 8 : t === "b" ? 1 : 4;
          const out: number[] = [];
          for (let k = 0; k < n; k++) {
            const o = k * size;
            out.push(t === "d" ? raw.readDoubleLE(o) : t === "f" ? raw.readFloatLE(o) : t === "i" ? raw.readInt32LE(o) : t === "l" ? Number(raw.readBigInt64LE(o)) : raw[o]);
          }
          props.push(out);
        }
        p += clen;
        break;
      }
      default:
        throw new Error(`Unknown FBX property type '${t}' at byte ${p - 1}`);
    }
  }
  return { props, end: p };
}

/** Parses the node tree of a binary FBX. Arrays are decoded only under nodes named in `arrayNodes`. */
export function parseBinaryFbx(buf: Buffer, arrayNodes: Set<string> = new Set(["Vertices", "PolygonVertexIndex"])): { version: number; nodes: FbxNode[] } {
  if (buf.toString("binary", 0, 21) !== MAGIC) throw new Error("Not a binary FBX");
  const version = buf.readUInt32LE(23);
  const wide = version >= 7500;
  const headerLen = wide ? 25 : 13;
  const readNode = (at: number): { node: FbxNode | null; end: number } => {
    const endOffset = wide ? Number(buf.readBigUInt64LE(at)) : buf.readUInt32LE(at);
    const numProps = wide ? Number(buf.readBigUInt64LE(at + 8)) : buf.readUInt32LE(at + 4);
    const nameLen = buf[at + (wide ? 24 : 12)];
    if (endOffset === 0) return { node: null, end: at + headerLen };
    const nameAt = at + headerLen;
    const name = buf.toString("utf8", nameAt, nameAt + nameLen);
    const { props, end: propsEnd } = readProps(buf, nameAt + nameLen, numProps, arrayNodes.has(name));
    const children: FbxNode[] = [];
    let p = propsEnd;
    while (p < endOffset) {
      const r = readNode(p);
      if (!r.node) {
        p = r.end;
        break;
      }
      children.push(r.node);
      p = r.end;
    }
    return { node: { name, props, children }, end: endOffset };
  };
  const nodes: FbxNode[] = [];
  let p = 27;
  while (p < buf.length - headerLen) {
    const r = readNode(p);
    if (!r.node) break;
    nodes.push(r.node);
    p = r.end;
  }
  return { version, nodes };
}

function child(n: FbxNode | undefined, name: string): FbxNode | undefined {
  return n?.children.find((c) => c.name === name);
}

function globalProp(nodes: FbxNode[], key: string): unknown {
  const props = child(nodes.find((n) => n.name === "GlobalSettings"), "Properties70");
  const hit = props?.children.find((c) => c.name === "P" && c.props[0] === key);
  return hit ? hit.props[hit.props.length - 1] : undefined;
}

const AXES = ["X", "Y", "Z"] as const;

export function inspectFbx(file: string): FbxReport {
  const buf = fs.readFileSync(file);
  const warnings: string[] = [];
  const rep: FbxReport = {
    file,
    format: "fbx",
    encoding: "binary",
    bytes: buf.length,
    unitScaleFactor: 1,
    metresPerUnit: 0.01,
    meshes: 0,
    polygons: 0,
    vertices: 0,
    models: 0,
    materials: [],
    textures: [],
    animations: [],
    skinned: false,
    cameras: 0,
    lights: 0,
    warnings
  };
  const dir = path.dirname(file);
  if (buf.toString("binary", 0, 21) !== MAGIC) {
    rep.encoding = "ascii";
    const txt = buf.toString("utf8");
    const usf = /"UnitScaleFactor",\s*"double",\s*"Number",\s*"",\s*([-\d.eE+]+)/.exec(txt);
    if (usf) rep.unitScaleFactor = Number(usf[1]);
    rep.meshes = (txt.match(/^\s*Geometry:/gm) || []).length;
    rep.models = (txt.match(/^\s*Model:/gm) || []).length;
    for (const m of txt.matchAll(/^\s*Material:\s*\d+,\s*"Material::([^"]*)"/gm)) rep.materials.push(m[1]);
    for (const m of txt.matchAll(/RelativeFilename:\s*"([^"]*)"/g)) rep.textures.push({ name: path.basename(m[1]), file: m[1], embedded: false, found: fs.existsSync(path.resolve(dir, m[1])) });
    for (const m of txt.matchAll(/AnimationStack:\s*\d+,\s*"AnimStack::([^"]*)"/g)) rep.animations.push(m[1]);
    rep.skinned = /Deformer:\s*\d+,\s*"[^"]*",\s*"Skin"/.test(txt);
    warnings.push("ASCII FBX: only units, counts and texture links were read. After Effects imports binary FBX more reliably; re-export as binary if the import fails.");
  } else {
    const { version, nodes } = parseBinaryFbx(buf);
    rep.version = version;
    const creator = nodes.find((n) => n.name === "Creator");
    if (creator && typeof creator.props[0] === "string") rep.creator = creator.props[0];
    const usf = globalProp(nodes, "UnitScaleFactor");
    if (typeof usf === "number" && usf > 0) rep.unitScaleFactor = usf;
    const up = globalProp(nodes, "UpAxis");
    if (typeof up === "number" && up >= 0 && up <= 2) rep.upAxis = AXES[up];
    const objects = nodes.find((n) => n.name === "Objects");
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (const o of objects?.children ?? []) {
      const kind = typeof o.props[2] === "string" ? (o.props[2] as string) : "";
      const name = typeof o.props[1] === "string" ? (o.props[1] as string).split("\u0000")[0] : "";
      if (o.name === "Geometry" && kind === "Mesh") {
        rep.meshes++;
        const v = child(o, "Vertices")?.props[0];
        if (Array.isArray(v)) {
          rep.vertices += v.length / 3;
          for (let i = 0; i + 2 < v.length; i += 3) {
            for (let a = 0; a < 3; a++) {
              if (v[i + a] < min[a]) min[a] = v[i + a];
              if (v[i + a] > max[a]) max[a] = v[i + a];
            }
          }
        }
        const idx = child(o, "PolygonVertexIndex")?.props[0];
        if (Array.isArray(idx)) rep.polygons += idx.filter((x: number) => x < 0).length;
      } else if (o.name === "Model") {
        rep.models++;
        if (kind === "Camera") rep.cameras++;
        if (kind === "Light") rep.lights++;
      } else if (o.name === "Material") {
        rep.materials.push(name);
      } else if (o.name === "Texture") {
        const rel = child(o, "RelativeFilename")?.props[0];
        const abs = child(o, "FileName")?.props[0];
        const f = typeof rel === "string" && rel ? rel : typeof abs === "string" ? abs : undefined;
        rep.textures.push({ name, file: f, embedded: false, found: f ? fs.existsSync(path.resolve(dir, f)) || fs.existsSync(path.resolve(dir, path.basename(f))) : undefined });
      } else if (o.name === "Video") {
        const content = child(o, "Content")?.props[0] as { rawBytes?: number } | undefined;
        if (content && typeof content.rawBytes === "number" && content.rawBytes > 0) {
          const t = rep.textures.find((x) => x.file && name && x.file.includes(path.basename(name)));
          if (t) t.embedded = true;
          else rep.textures.push({ name, embedded: true });
        }
      } else if (o.name === "AnimationStack") {
        rep.animations.push(name);
      } else if (o.name === "Deformer" && kind === "Skin") {
        rep.skinned = true;
      }
    }
    if (rep.vertices > 0) {
      rep.size = { x: max[0] - min[0], y: max[1] - min[1], z: max[2] - min[2], units: "model units" };
    }
    if (version < 7100) warnings.push(`FBX version ${version}: very old; re-export as FBX 2014 or later.`);
  }
  rep.metresPerUnit = rep.unitScaleFactor / 100;
  if (rep.size) {
    const m = rep.metresPerUnit;
    rep.sizeMetres = { x: +(rep.size.x * m).toFixed(4), y: +(rep.size.y * m).toFixed(4), z: +(rep.size.z * m).toFixed(4) };
  }
  if (rep.meshes === 0) warnings.push("No mesh found.");
  if (rep.polygons > 300000) warnings.push(`${rep.polygons} polygons: heavy for Advanced 3D; decimate before import.`);
  if (rep.materials.length && !rep.textures.length) warnings.push("Materials without textures: the model shows plain colours (a label or print has to be a texture in the file).");
  const missing = rep.textures.filter((t) => !t.embedded && t.found === false);
  if (missing.length) warnings.push(`Texture files not found next to the FBX: ${missing.map((t) => t.file).join(", ")}. Keep them in the same folder as the FBX.`);
  if (rep.animations.length > 1) warnings.push(`${rep.animations.length} animation stacks: After Effects plays one; which one is not scriptable.`);
  if (rep.skinned) warnings.push("Skinned (bones): if the animation does not play, bake it in the 3D app (resample all keys) and export again.");
  if (rep.cameras || rep.lights) warnings.push(`The file has ${rep.cameras} camera(s) and ${rep.lights} light(s); After Effects can bring them in with the model.`);
  return rep;
}
