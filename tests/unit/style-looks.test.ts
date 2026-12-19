import { describe, expect, it } from "vitest";
import * as fs from "node:fs";
import { PRODUCT_FORBIDDEN, PRODUCT_PRESETS, STYLE_LOOKS, productPreset, styleLook } from "../../src/core/style-looks.js";

const estilos = JSON.parse(fs.readFileSync("skills/_shared/estilos.json", "utf8")).estilos as { id: string }[];
const RANGES: Record<string, [number, number]> = { Exposure2012: [-1.5, 1.5], ColorGradeGlobalHue: [0, 359], SplitToningHighlightHue: [0, 359], SplitToningShadowHue: [0, 359] };

describe("style family looks for Lightroom", () => {
  it("has one look per style family and nothing else", () => {
    expect(Object.keys(STYLE_LOOKS).sort()).toEqual(estilos.map((e) => e.id).sort());
  });

  it("keeps values in Lightroom ranges and avoids white balance", () => {
    for (const [id, l] of Object.entries({ ...STYLE_LOOKS, ...PRODUCT_PRESETS })) {
      for (const [k, v] of Object.entries(l.lightroom)) {
        expect(k, id).not.toMatch(/^(Temperature|Tint|WhiteBalance)$/);
        if (typeof v !== "number") continue;
        const [lo, hi] = RANGES[k] ?? [-100, 100];
        expect(v, `${id} ${k}`).toBeGreaterThanOrEqual(lo);
        expect(v, `${id} ${k}`).toBeLessThanOrEqual(hi);
      }
    }
  });

  it("product presets never change the product colour", () => {
    for (const [id, l] of Object.entries(PRODUCT_PRESETS)) for (const k of Object.keys(l.lightroom)) expect(k, id).not.toMatch(PRODUCT_FORBIDDEN);
  });

  it("names the choices when an id is unknown", () => {
    expect(() => styleLook("nao-existe")).toThrow(/editorial/);
    expect(() => productPreset("nao-existe")).toThrow(/fundo-branco/);
  });
});
