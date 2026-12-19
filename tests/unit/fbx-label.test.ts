import { describe, it, expect } from "vitest";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import * as zlib from "node:zlib";
import { inspectFbx, parseBinaryFbx } from "../../src/core/fbx-inspect.js";
import { wrapLabelOnModel } from "../../src/core/model-label.js";
import { inspectModel } from "../../src/core/glb-inspect.js";

// A tiny binary FBX writer (version 7400, 32-bit records): enough to test the parser and the label wrap without
// shipping a model file.
type Prop = ["S", string] | ["L", number] | ["I", number] | ["D", number] | ["d", number[]] | ["i", number[]];
interface Node {
  name: string;
  props?: Prop[];
  children?: Node[];
}

function propBytes(p: Prop): Buffer {
  const [t, v] = p;
  const tag = Buffer.from(t, "latin1");
  switch (t) {
    case "S": {
      const s = Buffer.from(v as string, "utf8");
      const len = Buffer.alloc(4);
      len.writeUInt32LE(s.length);
      return Buffer.concat([tag, len, s]);
    }
    case "L": {
      const b = Buffer.alloc(8);
      b.writeBigInt64LE(BigInt(v as number));
      return Buffer.concat([tag, b]);
    }
    case "I": {
      const b = Buffer.alloc(4);
      b.writeInt32LE(v as number);
      return Buffer.concat([tag, b]);
    }
    case "D": {
      const b = Buffer.alloc(8);
      b.writeDoubleLE(v as number);
      return Buffer.concat([tag, b]);
    }
    default: {
      const arr = v as number[];
      const size = t === "d" ? 8 : 4;
      const raw = Buffer.alloc(arr.length * size);
      arr.forEach((x, k) => (t === "d" ? raw.writeDoubleLE(x, k * size) : raw.writeInt32LE(x, k * size)));
      const packed = zlib.deflateSync(raw);
      const head = Buffer.alloc(12);
      head.writeUInt32LE(arr.length, 0);
      head.writeUInt32LE(1, 4); // zlib
      head.writeUInt32LE(packed.length, 8);
      return Buffer.concat([tag, head, packed]);
    }
  }
}

function nodeBytes(n: Node, at: number): Buffer {
  const props = Buffer.concat((n.props ?? []).map(propBytes));
  const name = Buffer.from(n.name, "latin1");
  const headLen = 13 + name.length;
  const kids: Buffer[] = [];
  let p = at + headLen + props.length;
  for (const c of n.children ?? []) {
    const b = nodeBytes(c, p);
    kids.push(b);
    p += b.length;
  }
  if (n.children?.length) {
    kids.push(Buffer.alloc(13)); // null record closes the child list
    p += 13;
  }
  const head = Buffer.alloc(13);
  head.writeUInt32LE(p, 0);
  head.writeUInt32LE((n.props ?? []).length, 4);
  head.writeUInt32LE(props.length, 8);
  head[12] = name.length;
  return Buffer.concat([head, name, props, ...kids]);
}

function writeFbx(file: string, nodes: Node[]): void {
  const header = Buffer.alloc(27);
  header.write("Kaydara FBX Binary  \u0000", 0, "binary");
  header[21] = 0x1a;
  header[22] = 0;
  header.writeUInt32LE(7400, 23);
  const parts: Buffer[] = [header];
  let p = 27;
  for (const n of nodes) {
    const b = nodeBytes(n, p);
    parts.push(b);
    p += b.length;
  }
  parts.push(Buffer.alloc(13));
  fs.writeFileSync(file, Buffer.concat(parts));
}

const P = (key: string, type: string, v: Prop): Node => ({ name: "P", props: [["S", key], ["S", type], ["S", ""], ["S", ""], v] });

/** A can: open cylinder (radius 3.3, height 12 in cm) as quads, and a small tab mesh on top. */
function canFbx(file: string): void {
  const seg = 24, r = 3.3, h = 12;
  const v: number[] = [];
  for (let k = 0; k < seg; k++) {
    const a = (k / seg) * Math.PI * 2;
    v.push(r * Math.sin(a), 0, r * Math.cos(a), r * Math.sin(a), h, r * Math.cos(a));
  }
  const idx: number[] = [];
  for (let k = 0; k < seg; k++) {
    const a0 = k * 2, a1 = k * 2 + 1, b0 = ((k + 1) % seg) * 2, b1 = b0 + 1;
    idx.push(a0, b0, b1, -(a1 + 1)); // last index of a polygon is stored as -(i + 1)
  }
  const tab = [-1, h, -1, 1, h, -1, 1, h + 0.2, 1, -1, h + 0.2, 1];
  writeFbx(file, [
    { name: "Creator", props: [["S", "mcp test"]] },
    { name: "GlobalSettings", children: [{ name: "Properties70", children: [P("UpAxis", "int", ["I", 1]), P("UnitScaleFactor", "double", ["D", 1])] }] },
    {
      name: "Objects",
      children: [
        { name: "Geometry", props: [["L", 10], ["S", "can_mesh\u0000\u0001Geometry"], ["S", "Mesh"]], children: [{ name: "Vertices", props: [["d", v]] }, { name: "PolygonVertexIndex", props: [["i", idx]] }] },
        { name: "Model", props: [["L", 20], ["S", "can\u0000\u0001Model"], ["S", "Mesh"]], children: [{ name: "Properties70" }] },
        { name: "Geometry", props: [["L", 11], ["S", "tab_mesh\u0000\u0001Geometry"], ["S", "Mesh"]], children: [{ name: "Vertices", props: [["d", tab]] }, { name: "PolygonVertexIndex", props: [["i", [0, 1, 2, -4]]] }] },
        { name: "Model", props: [["L", 21], ["S", "tab\u0000\u0001Model"], ["S", "Mesh"]], children: [{ name: "Properties70" }] },
        { name: "Material", props: [["L", 30], ["S", "can\u0000\u0001Material"], ["S", ""]] }
      ]
    },
    {
      name: "Connections",
      children: [
        { name: "C", props: [["S", "OO"], ["L", 10], ["L", 20]] },
        { name: "C", props: [["S", "OO"], ["L", 20], ["L", 0]] },
        { name: "C", props: [["S", "OO"], ["L", 11], ["L", 21]] },
        { name: "C", props: [["S", "OO"], ["L", 21], ["L", 0]] }
      ]
    }
  ]);
}

/** Smallest valid PNG: w x h, RGB, one colour. */
function png(file: string, w: number, h: number): void {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (b: Buffer) => {
    let c = 0xffffffff;
    for (const x of b) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type, "latin1"), data]);
    const c = Buffer.alloc(4);
    c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const rows = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) rows.set([94, 53, 177], y * (w * 3 + 1) + 1 + x * 3);
  fs.writeFileSync(file, Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(rows)), chunk("IEND", Buffer.alloc(0))]));
}

describe("FBX reading and the label wrap (19/12/2026)", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mcp-fbx-"));
  const fbx = path.join(dir, "lata.fbx");
  canFbx(fbx);

  it("parses the binary node tree and decodes zlib arrays", () => {
    const { version, nodes } = parseBinaryFbx(fs.readFileSync(fbx));
    expect(version).toBe(7400);
    const geo = nodes.find((n) => n.name === "Objects")!.children.find((c) => c.name === "Geometry")!;
    const v = geo.children.find((c) => c.name === "Vertices")!.props[0] as number[];
    expect(v.length).toBe(24 * 2 * 3);
    expect(v[4]).toBeCloseTo(12);
  });

  it("reports units, meshes, polygons and size in metres", () => {
    const rep = inspectFbx(fbx);
    expect(rep.encoding).toBe("binary");
    expect(rep.creator).toBe("mcp test");
    expect(rep.unitScaleFactor).toBe(1);
    expect(rep.metresPerUnit).toBe(0.01);
    expect(rep.upAxis).toBe("Y");
    expect(rep.meshes).toBe(2);
    expect(rep.models).toBe(2);
    expect(rep.polygons).toBe(25);
    expect(rep.materials).toEqual(["can"]);
    expect(rep.sizeMetres!.y).toBeCloseTo(0.122, 3);
    expect(rep.warnings.join(" ")).toMatch(/without textures/);
  });

  it("wraps a label on the tallest mesh, with the art aspect it needs, into a valid GLB", () => {
    const label = path.join(dir, "rotulo.png");
    png(label, 64, 32);
    const out = path.join(dir, "lata_rotulo.glb");
    const rep = wrapLabelOnModel({ modelPath: fbx, labelPath: label, outPath: out });
    expect(rep.bodyMesh).toMatch(/can/);
    expect(rep.metresPerUnit).toBe(0.01);
    expect(rep.heightMetres).toBeCloseTo(0.12, 2);
    expect(rep.radiusMetres).toBeCloseTo(0.033, 3);
    // circumference 2*pi*3.3 = 20.73 cm over a 12 cm wall: about 1.73 : 1
    expect(rep.labelAspect).toBeGreaterThan(1.6);
    expect(rep.labelAspect).toBeLessThan(1.85);
    expect(rep.suggestedPixels.width / rep.suggestedPixels.height).toBeCloseTo(rep.labelAspect, 1);
    expect(rep.triangles.label).toBeGreaterThan(0);
    const glb = inspectModel(out);
    expect(glb.format).toBe("glb");
    expect(glb.materials).toEqual(expect.arrayContaining(["rotulo", "metal"]));
    expect(glb.textures.length).toBe(1);
    expect(glb.textures[0].mimeType).toBe("image/png");
  });

  it("refuses a model that is not FBX and a label that is not an image", () => {
    expect(() => wrapLabelOnModel({ modelPath: path.join(dir, "x.glb"), labelPath: fbx, outPath: path.join(dir, "o.glb") })).toThrow(/fbx/i);
    expect(() => wrapLabelOnModel({ modelPath: fbx, labelPath: fbx, outPath: path.join(dir, "o.glb") })).toThrow(/PNG or JPEG/);
  });
});
