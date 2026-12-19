/**
 * A .mogrt is a zip with definition.json (what Premiere shows in Essential Graphics) next to the After Effects project.
 * Premiere clamps a slider to the min/max written there, and After Effects writes the slider's UI range (0–100 unless
 * someone edits it by hand; scripts cannot). patchMogrtDefinition rewrites definition.json in place and copies every
 * other entry byte for byte, so a template can expose, say, "Tamanho (%)" from 0 to 300.
 */
import * as fs from "node:fs";
import * as zlib from "node:zlib";

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

interface ZipEntry {
  name: string;
  nameBytes: Buffer;
  method: number;
  flags: number;
  time: number;
  date: number;
  crc: number;
  compSize: number;
  size: number;
  extra: Buffer;
  comment: Buffer;
  extAttr: number;
  intAttr: number;
  versionMade: number;
  versionNeeded: number;
  data: Buffer;
}

export function readZip(buf: Buffer): ZipEntry[] {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("Not a zip file (no end of central directory).");
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const out: ZipEntry[] = [];
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error("Broken zip central directory.");
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const localOff = buf.readUInt32LE(p + 42);
    const compSize = buf.readUInt32LE(p + 20);
    if (compSize === 0xffffffff || localOff === 0xffffffff) throw new Error("Zip64 is not supported.");
    const nameBytes = buf.subarray(p + 46, p + 46 + nameLen);
    const lNameLen = buf.readUInt16LE(localOff + 26);
    const lExtraLen = buf.readUInt16LE(localOff + 28);
    const dataStart = localOff + 30 + lNameLen + lExtraLen;
    out.push({
      name: nameBytes.toString("utf8"),
      nameBytes: Buffer.from(nameBytes),
      versionMade: buf.readUInt16LE(p + 4),
      versionNeeded: buf.readUInt16LE(p + 6),
      flags: buf.readUInt16LE(p + 8) & ~0x0008,
      method: buf.readUInt16LE(p + 10),
      time: buf.readUInt16LE(p + 12),
      date: buf.readUInt16LE(p + 14),
      crc: buf.readUInt32LE(p + 16),
      compSize,
      size: buf.readUInt32LE(p + 24),
      extra: Buffer.from(buf.subarray(p + 46 + nameLen, p + 46 + nameLen + extraLen)),
      comment: Buffer.from(buf.subarray(p + 46 + nameLen + extraLen, p + 46 + nameLen + extraLen + commentLen)),
      intAttr: buf.readUInt16LE(p + 36),
      extAttr: buf.readUInt32LE(p + 38),
      data: Buffer.from(buf.subarray(dataStart, dataStart + compSize))
    });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}

export function entryContent(e: ZipEntry): Buffer {
  if (e.method === 0) return e.data;
  if (e.method === 8) return zlib.inflateRawSync(e.data);
  throw new Error(`Zip method ${e.method} is not supported (${e.name}).`);
}

export function setEntryContent(e: ZipEntry, content: Buffer): void {
  e.data = e.method === 8 ? zlib.deflateRawSync(content) : content;
  e.method = e.method === 0 ? 0 : 8;
  e.crc = crc32(content);
  e.size = content.length;
  e.compSize = e.data.length;
}

export function writeZip(entries: ZipEntry[]): Buffer {
  const parts: Buffer[] = [];
  const central: Buffer[] = [];
  let off = 0;
  for (const e of entries) {
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0);
    lh.writeUInt16LE(e.versionNeeded, 4);
    lh.writeUInt16LE(e.flags, 6);
    lh.writeUInt16LE(e.method, 8);
    lh.writeUInt16LE(e.time, 10);
    lh.writeUInt16LE(e.date, 12);
    lh.writeUInt32LE(e.crc, 14);
    lh.writeUInt32LE(e.compSize, 18);
    lh.writeUInt32LE(e.size, 22);
    lh.writeUInt16LE(e.nameBytes.length, 26);
    lh.writeUInt16LE(0, 28);
    parts.push(lh, e.nameBytes, e.data);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0);
    ch.writeUInt16LE(e.versionMade, 4);
    ch.writeUInt16LE(e.versionNeeded, 6);
    ch.writeUInt16LE(e.flags, 8);
    ch.writeUInt16LE(e.method, 10);
    ch.writeUInt16LE(e.time, 12);
    ch.writeUInt16LE(e.date, 14);
    ch.writeUInt32LE(e.crc, 16);
    ch.writeUInt32LE(e.compSize, 20);
    ch.writeUInt32LE(e.size, 24);
    ch.writeUInt16LE(e.nameBytes.length, 28);
    ch.writeUInt16LE(e.extra.length, 30);
    ch.writeUInt16LE(e.comment.length, 32);
    ch.writeUInt16LE(0, 34);
    ch.writeUInt16LE(e.intAttr, 36);
    ch.writeUInt32LE(e.extAttr, 38);
    ch.writeUInt32LE(off, 42);
    central.push(ch, e.nameBytes, e.extra, e.comment);
    off += 30 + e.nameBytes.length + e.data.length;
  }
  const cd = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(cd.length, 12);
  end.writeUInt32LE(off, 16);
  return Buffer.concat([...parts, cd, end]);
}

/** Every property object of a definition.json (they carry capPropUIName). */
function eachProperty(o: unknown, fn: (p: Record<string, unknown>) => void): void {
  if (Array.isArray(o)) for (const v of o) eachProperty(v, fn);
  else if (o && typeof o === "object") {
    const rec = o as Record<string, unknown>;
    if (typeof rec.capPropUIName === "string") fn(rec);
    for (const v of Object.values(rec)) eachProperty(v, fn);
  }
}

/**
 * Widen the range of named sliders (capPropType 1) in a .mogrt: { "Tamanho (%)": [0, 300] }. Returns the names
 * changed. The file is rewritten only when something changed.
 */
export function setMogrtSliderRanges(file: string, ranges: Record<string, [number, number]>): string[] {
  const entries = readZip(fs.readFileSync(file));
  const def = entries.find((e) => e.name === "definition.json");
  if (!def) throw new Error(`${file} has no definition.json (not a Motion Graphics template).`);
  const raw = entryContent(def);
  const bom = raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf;
  const json = JSON.parse(raw.toString("utf8").replace(/^\uFEFF/, ""));
  const changed: string[] = [];
  eachProperty(json, (p) => {
    const r = ranges[p.capPropUIName as string];
    if (!r || p.capPropType !== 1) return;
    if (p.capPropMin === r[0] && p.capPropMax === r[1]) return;
    p.capPropMin = r[0];
    p.capPropMax = r[1];
    changed.push(p.capPropUIName as string);
  });
  if (!changed.length) return [];
  const text = Buffer.from(JSON.stringify(json), "utf8");
  setEntryContent(def, bom ? Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), text]) : text);
  const tmp = file + ".tmp";
  fs.writeFileSync(tmp, writeZip(entries));
  try {
    fs.renameSync(tmp, file);
  } catch {
    // Windows will not replace a read-only file
    fs.chmodSync(file, 0o644);
    fs.renameSync(tmp, file);
  }
  return [...new Set(changed)];
}
