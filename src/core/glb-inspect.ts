/**
 * Reads a glTF model (.glb, or .gltf with its JSON) without After Effects: meshes, triangles, textures and their
 * pixel size, animations and their length, and what will make it heavy in After Effects' Advanced 3D renderer.
 */
import * as fs from "node:fs";
import * as path from "node:path";

export interface ModelReport {
  file: string;
  format: "glb" | "gltf";
  bytes: number;
  generator?: string;
  copyright?: string;
  meshes: number;
  primitives: number;
  triangles: number;
  vertices: number;
  materials: string[];
  textures: Array<{ index: number; mimeType?: string; width?: number; height?: number; bytes?: number; uri?: string }>;
  animations: Array<{ name: string; seconds: number }>;
  skinned: boolean;
  /** Size of the first mesh's POSITION bounds, in model units (node transforms not applied). */
  size?: { x: number; y: number; z: number; units: string };
  warnings: string[];
}

interface GltfJson {
  asset?: { generator?: string; copyright?: string };
  meshes?: Array<{ primitives: Array<{ attributes: Record<string, number>; indices?: number; mode?: number }> }>;
  accessors?: Array<{ count: number; min?: number[]; max?: number[]; bufferView?: number }>;
  bufferViews?: Array<{ buffer: number; byteOffset?: number; byteLength: number }>;
  buffers?: Array<{ byteLength: number; uri?: string }>;
  images?: Array<{ bufferView?: number; mimeType?: string; uri?: string }>;
  materials?: Array<{ name?: string }>;
  animations?: Array<{ name?: string; samplers: Array<{ input: number }> }>;
  skins?: unknown[];
}

/** Width and height from a PNG or JPEG header. */
export function imageSize(buf: Buffer): { width: number; height: number } | undefined {
  if (buf.length > 24 && buf.readUInt32BE(0) === 0x89504e47) return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) {
        i++;
        continue;
      }
      const marker = buf[i + 1];
      const len = buf.readUInt16BE(i + 2);
      // SOF0..SOF15 except DHT (C4), JPG (C8) and DAC (CC)
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
      }
      i += 2 + len;
    }
  }
  return undefined;
}

function parseGlb(buf: Buffer): { json: GltfJson; bin?: Buffer } {
  if (buf.length < 20 || buf.toString("ascii", 0, 4) !== "glTF") throw new Error("Not a .glb file (no glTF header).");
  let off = 12;
  let json: GltfJson | undefined;
  let bin: Buffer | undefined;
  while (off + 8 <= buf.length) {
    const len = buf.readUInt32LE(off);
    const type = buf.readUInt32LE(off + 4);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 0x4e4f534a) json = JSON.parse(data.toString("utf8")) as GltfJson;
    else if (type === 0x004e4942) bin = data;
    off += 8 + len;
  }
  if (!json) throw new Error("The .glb has no JSON chunk.");
  return { json, bin };
}

const r3 = (n: number) => Math.round(n * 1000) / 1000;

export function inspectModel(file: string, limits: { triangles?: number; textureSide?: number; megabytes?: number } = {}): ModelReport {
  const maxTris = limits.triangles ?? 500000;
  const maxSide = limits.textureSide ?? 4096;
  const maxMb = limits.megabytes ?? 150;
  const raw = fs.readFileSync(file);
  const ext = path.extname(file).toLowerCase();
  const isGlb = ext === ".glb" || raw.toString("ascii", 0, 4) === "glTF";
  const { json, bin } = isGlb ? parseGlb(raw) : { json: JSON.parse(raw.toString("utf8")) as GltfJson, bin: undefined };
  const acc = json.accessors ?? [];
  let primitives = 0;
  let triangles = 0;
  let vertices = 0;
  for (const m of json.meshes ?? []) {
    for (const p of m.primitives) {
      primitives++;
      const mode = p.mode ?? 4;
      const posCount = acc[p.attributes.POSITION]?.count ?? 0;
      vertices += posCount;
      const n = p.indices !== undefined ? (acc[p.indices]?.count ?? 0) : posCount;
      if (mode === 4) triangles += Math.floor(n / 3);
      else if (mode === 5 || mode === 6) triangles += Math.max(0, n - 2);
    }
  }
  const textures: ModelReport["textures"] = [];
  (json.images ?? []).forEach((img, index) => {
    const t: ModelReport["textures"][number] = { index, mimeType: img.mimeType };
    let data: Buffer | undefined;
    if (img.bufferView !== undefined && bin && json.bufferViews) {
      const bv = json.bufferViews[img.bufferView];
      data = bin.subarray(bv.byteOffset ?? 0, (bv.byteOffset ?? 0) + bv.byteLength);
    } else if (img.uri && !img.uri.startsWith("data:")) {
      t.uri = img.uri;
      const p = path.join(path.dirname(file), decodeURIComponent(img.uri));
      if (fs.existsSync(p)) data = fs.readFileSync(p);
    } else if (img.uri?.startsWith("data:")) {
      data = Buffer.from(img.uri.split(",")[1] ?? "", "base64");
    }
    if (data) {
      t.bytes = data.length;
      const s = imageSize(data);
      if (s) Object.assign(t, s);
    }
    textures.push(t);
  });
  const animations = (json.animations ?? []).map((a, i) => {
    let seconds = 0;
    for (const s of a.samplers) seconds = Math.max(seconds, acc[s.input]?.max?.[0] ?? 0);
    return { name: a.name || `Animation ${i + 1}`, seconds: r3(seconds) };
  });
  let size: ModelReport["size"];
  const first = json.meshes?.[0]?.primitives?.[0];
  const pa = first ? acc[first.attributes.POSITION] : undefined;
  if (pa?.min && pa.max) size = { x: r3(pa.max[0] - pa.min[0]), y: r3(pa.max[1] - pa.min[1]), z: r3(pa.max[2] - pa.min[2]), units: "model units (glTF: metres)" };

  const warnings: string[] = [];
  if (triangles > maxTris) warnings.push(`${triangles} triangles: heavy for Advanced 3D (over ${maxTris}). Decimate it or expect slow previews.`);
  for (const t of textures) {
    if ((t.width ?? 0) > maxSide || (t.height ?? 0) > maxSide) warnings.push(`Texture ${t.index} is ${t.width}x${t.height}: over ${maxSide} px uses a lot of GPU memory; 2048 is usually enough for video.`);
    if (t.uri && t.bytes === undefined) warnings.push(`Texture file '${t.uri}' is missing next to the .gltf: After Effects will show the model without it. Prefer a .glb.`);
  }
  if (raw.length > maxMb * 1024 * 1024) warnings.push(`${Math.round(raw.length / 1048576)} MB file: import and previews will be slow.`);
  if (animations.length > 1) {
    warnings.push(
      `${animations.length} animations (${animations.map((a) => a.name).join(", ")}). Choosing which one plays is done in After Effects (layer > Animation options); scripts cannot pick it. Time Remapping works on whichever plays.`
    );
  }
  if (size && Math.max(size.x, size.y, size.z) > 50) warnings.push("The model is large in its own units (probably centimetres): scale it down in After Effects and check the anchor point.");
  if (!isGlb && (json.buffers ?? []).some((b) => b.uri && !b.uri.startsWith("data:") && !fs.existsSync(path.join(path.dirname(file), decodeURIComponent(b.uri))))) {
    warnings.push("A .bin buffer next to the .gltf is missing.");
  }
  return {
    file,
    format: isGlb ? "glb" : "gltf",
    bytes: raw.length,
    generator: json.asset?.generator,
    copyright: json.asset?.copyright,
    meshes: (json.meshes ?? []).length,
    primitives,
    triangles,
    vertices,
    materials: (json.materials ?? []).map((m, i) => m.name || `Material ${i + 1}`),
    textures,
    animations,
    skinned: (json.skins ?? []).length > 0,
    size,
    warnings
  };
}
