import { describe, it, expect } from "vitest";
import { mkdtempSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { installFontForUser, pickFont, readFontNames } from "../../src/core/fonts.js";

/** A minimal sfnt with only a 'name' table (Windows Unicode English records). */
function fakeFont(names: Record<number, string>, ttc = false): Buffer {
  const recs = Object.entries(names).map(([id, v]) => ({ id: Number(id), data: Buffer.from(v.split("").flatMap((c) => [0, c.charCodeAt(0)])) }));
  const strings = Buffer.concat(recs.map((r) => r.data));
  const header = Buffer.alloc(6 + recs.length * 12);
  header.writeUInt16BE(0, 0);
  header.writeUInt16BE(recs.length, 2);
  header.writeUInt16BE(6 + recs.length * 12, 4);
  let off = 0;
  recs.forEach((r, i) => {
    const p = 6 + i * 12;
    header.writeUInt16BE(3, p);
    header.writeUInt16BE(1, p + 2);
    header.writeUInt16BE(0x409, p + 4);
    header.writeUInt16BE(r.id, p + 6);
    header.writeUInt16BE(r.data.length, p + 8);
    header.writeUInt16BE(off, p + 10);
    off += r.data.length;
  });
  const nameTable = Buffer.concat([header, strings]);
  const pre = ttc ? 16 : 0;
  const dir = Buffer.alloc(12 + 16);
  dir.writeUInt32BE(0x00010000, 0);
  dir.writeUInt16BE(1, 4);
  dir.write("name", 12, "latin1");
  dir.writeUInt32BE(pre + 28, 20);
  dir.writeUInt32BE(nameTable.length, 24);
  const body = Buffer.concat([dir, nameTable]);
  if (!ttc) return body;
  const head = Buffer.alloc(16);
  head.write("ttcf", 0, "latin1");
  head.writeUInt32BE(0x00010000, 4);
  head.writeUInt32BE(1, 8);
  head.writeUInt32BE(16, 12);
  return Buffer.concat([head, body]);
}

describe("fonts", () => {
  const dir = mkdtempSync(join(tmpdir(), "fonts-"));

  it("reads family, style, full and PostScript names (ttf and ttc)", () => {
    const f = join(dir, "Marca-Bold.ttf");
    writeFileSync(f, fakeFont({ 1: "Marca", 2: "Bold", 4: "Marca Bold", 6: "Marca-Bold" }));
    expect(readFontNames(f)).toEqual({ family: "Marca", subfamily: "Bold", fullName: "Marca Bold", postScriptName: "Marca-Bold" });
    const c = join(dir, "Marca.ttc");
    writeFileSync(c, fakeFont({ 1: "Marca", 2: "Regular", 6: "Marca-Regular" }, true));
    expect(readFontNames(c).postScriptName).toBe("Marca-Regular");
  });

  it("installs for the user (dry run on Windows and macOS paths) and refuses non-fonts", () => {
    const f = join(dir, "Marca-Bold.otf");
    writeFileSync(f, fakeFont({ 1: "Marca", 2: "Bold", 4: "Marca Bold", 6: "Marca-Bold" }));
    const w = installFontForUser(f, { platform: "win32", localAppData: "C:\\Users\\x\\AppData\\Local", dryRun: true });
    expect(w.installedTo).toMatch(/Microsoft[\\/]Windows[\\/]Fonts[\\/]Marca-Bold\.otf$/);
    expect(w.registry).toContain("Marca Bold (OpenType)");
    const m = installFontForUser(f, { platform: "darwin", home: dir });
    expect(m.installedTo).toBe(join(dir, "Library", "Fonts", "Marca-Bold.otf"));
    expect(existsSync(m.installedTo)).toBe(true);
    expect(() => installFontForUser(join(dir, "x.txt"))).toThrow(/Not a font/);
  });

  it("resolves display names to PostScript names", () => {
    const fonts = [
      { postScriptName: "Georgia", family: "Georgia", style: "Regular" },
      { postScriptName: "Georgia-Bold", family: "Georgia", style: "Bold" },
      { postScriptName: "Arial-Black", family: "Arial", style: "Black" },
      { postScriptName: "ArialMT", family: "Arial", style: "Regular" }
    ];
    expect(pickFont("Georgia-Bold", fonts)?.postScriptName).toBe("Georgia-Bold");
    expect(pickFont("Georgia Bold", fonts)?.postScriptName).toBe("Georgia-Bold");
    expect(pickFont("georgia", fonts)?.postScriptName).toBe("Georgia");
    expect(pickFont("Arial Black", fonts)?.postScriptName).toBe("Arial-Black");
    expect(pickFont("Arial", fonts)?.postScriptName).toBe("ArialMT");
    expect(pickFont("Helvetica Neue", fonts)).toBeNull();
  });
});
