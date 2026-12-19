import { describe, expect, it } from "vitest";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { crc32, entryContent, readZip, setMogrtSliderRanges } from "../../src/core/mogrt-zip.js";

const SRC = path.join(__dirname, "../../templates/legendas/Legenda MCP Vertical.mogrt");

function sliders(file: string): Record<string, [unknown, unknown]> {
  const def = readZip(fs.readFileSync(file)).find((e) => e.name === "definition.json")!;
  const out: Record<string, [unknown, unknown]> = {};
  const walk = (o: unknown): void => {
    if (Array.isArray(o)) o.forEach(walk);
    else if (o && typeof o === "object") {
      const r = o as Record<string, unknown>;
      if (r.capPropType === 1 && typeof r.capPropUIName === "string") out[r.capPropUIName] = [r.capPropMin, r.capPropMax];
      Object.values(r).forEach(walk);
    }
  };
  walk(JSON.parse(entryContent(def).toString("utf8").replace(/^\uFEFF/, "")));
  return out;
}

describe("mogrt slider ranges (Premiere clamps sliders to the range in definition.json)", () => {
  it("crc32 matches the known value", () => {
    expect(crc32(Buffer.from("123456789"))).toBe(0xcbf43926);
  });

  it("widens one slider and keeps every other entry byte for byte", () => {
    const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "mogrt-")), "t.mogrt");
    fs.copyFileSync(SRC, tmp);
    const before = readZip(fs.readFileSync(tmp));
    expect(setMogrtSliderRanges(tmp, { Tamanho: [5, 250] })).toEqual(["Tamanho"]);
    const after = readZip(fs.readFileSync(tmp));
    expect(after.map((e) => e.name)).toEqual(before.map((e) => e.name));
    for (const e of after) {
      expect(crc32(entryContent(e))).toBe(e.crc);
      if (e.name !== "definition.json") expect(entryContent(e).equals(entryContent(before.find((b) => b.name === e.name)!))).toBe(true);
    }
    expect(sliders(tmp).Tamanho).toEqual([5, 250]);
    expect(sliders(tmp).Altura).toEqual([0, 100]);
    // a second call changes nothing
    expect(setMogrtSliderRanges(tmp, { Tamanho: [5, 250] })).toEqual([]);
  });
});
