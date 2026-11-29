/**
 * Illustrator production tools (1.16, 29/11/2026): preflight, text/font replacement, artboards, inspection,
 * find-and-modify, export formats, path cleanup.
 */
import { describe, it, expect } from "vitest";
import * as fs from "node:fs";
import * as vm from "node:vm";

const RUNTIME = fs.readFileSync("src/extendscript/es3-runtime.jsx", "utf8");
const AI = fs.readFileSync("src/extendscript/ai-handlers.jsx", "utf8");

function sandbox() {
  const sb: Record<string, unknown> = { app: { documents: [] } };
  vm.createContext(sb);
  vm.runInContext(RUNTIME + "\n" + AI, sb);
  return sb;
}

describe("Illustrator production helpers", () => {
  it("reads colours as hex (CMYK and gray approximated)", () => {
    const sb = sandbox();
    expect(vm.runInContext(`__aiColorHex({ typename: "RGBColor", red: 227, green: 6, blue: 19 })`, sb)).toBe("#E30613");
    expect(vm.runInContext(`__aiColorHex({ typename: "CMYKColor", cyan: 0, magenta: 0, yellow: 0, black: 100 })`, sb)).toBe("#000000");
    expect(vm.runInContext(`__aiColorHex({ typename: "GrayColor", gray: 0 })`, sb)).toBe("#FFFFFF");
  });

  it("simplify keeps the corners of a polyline and drops collinear points", () => {
    const sb = sandbox();
    const out = vm.runInContext(`__aiRdp([[0,0],[5,0.1],[10,0],[10,5],[10,10]], 0.5)`, sb) as number[][];
    expect(out).toEqual([
      [0, 0],
      [10, 0],
      [10, 10]
    ]);
  });

  it("simplify a closed loop: split at the farthest point (start and end are the same point)", () => {
    const sb = sandbox();
    const pts: number[][] = [];
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const r = 100 + (i % 2 ? 2 : -2);
      pts.push([r * Math.cos(a), r * Math.sin(a)]);
    }
    const anchors = pts.map((p) => ({ anchor: p, leftDirection: p, rightDirection: p }));
    (sb as { P: unknown }).P = {
      closed: true,
      pathPoints: Object.assign(anchors, {}),
      setEntirePath(a: number[][]) {
        this.pathPoints = a.map((p) => ({ anchor: p, leftDirection: p, rightDirection: p, pointType: 0 }));
      }
    };
    vm.runInContext("var PointType = { CORNER: 1, SMOOTH: 2 };", sb);
    const r = vm.runInContext(`__aiCleanupOne(P, "simplify", 4, 1, 100)`, sb) as { before: number; after: number };
    expect(r.before).toBe(64);
    expect(r.after).toBeGreaterThanOrEqual(4);
    expect(r.after).toBeLessThan(20);
  });

  it("artboard presets by name, with orientation; an unknown one lists the names", () => {
    const sb = sandbox();
    expect(vm.runInContext(`__aiPresetSize("Instagram post 3:4")`, sb)).toEqual([1080, 1440]);
    expect(vm.runInContext(`__aiPresetSize("a4", "landscape")`, sb)).toEqual([841.89, 595.28]);
    expect(vm.runInContext(`__aiPresetSize("story")`, sb)).toEqual([1080, 1920]);
    expect(() => vm.runInContext(`__aiPresetSize("nada")`, sb)).toThrow(/instagram post 3:4/);
  });

  it("escapes the search text for the regular expression", () => {
    const sb = sandbox();
    expect(vm.runInContext(`__aiEscapeRe("R$ 9,90 (mês)")`, sb)).toBe("R\\$ 9,90 \\(mês\\)");
  });

  it("effective ppi from the placement matrix (1 image pixel = 1 pt at scale 1)", () => {
    const sb = sandbox();
    expect(vm.runInContext(`__aiEffectivePpi({ matrix: { mValueA: 0.24, mValueB: 0, mValueC: 0, mValueD: 0.24 } })`, sb)).toBe(300);
  });
});

describe("Illustrator production handlers", () => {
  it("are reached before the older handlers and only for what they add", () => {
    expect(AI).toMatch(/var __prod = __aiProduction\(action, params \|\| \{\}\);\s+if \(__prod !== undefined\) return __prod;/);
    expect(AI).toMatch(/action === "ai\.artboard\.manage" && params\.operation && !\/\^\(add\|setActive\|remove\)\$\//);
    expect(AI).toMatch(/action === "ai\.export\.file" && \/\^\(pdf\|eps\|tiff\|tif\|psd\|dxf\|dwg\|webp\)\$\/i/);
  });

  it("PDF / EPS of an unsaved document is refused instead of turning the document into the PDF", () => {
    expect(AI).toMatch(/SAVE_REQUIRED/);
    expect(AI).toMatch(/__aiRestoreDocPath\(app\.activeDocument, keep\)/);
  });

  it("text replacement keeps the style of the first replaced character (sub-range contents)", () => {
    expect(AI).toMatch(/function __aiCharRange\(tf, start, len\)[\s\S]{0,200}r\.length = len;/);
    expect(AI).toMatch(/for \(var hi = hits\.length - 1; hi >= 0; hi--\)/); // from the end, so the offsets stay valid
  });

  it("path cleanup writes Illustrator handles the Illustrator way (left = incoming, right = outgoing)", () => {
    expect(AI).toMatch(/pt\.leftDirection = handles\[w\]\.l;[^\n]*incoming/);
    expect(AI).toMatch(/pt\.rightDirection = handles\[w\]\.r;[^\n]*outgoing/);
  });
});

describe("Illustrator 1.16: extras", () => {
  it("ai_replace_text can stay inside one artboard (language version on a duplicated artboard)", () => {
    expect(AI).toMatch(/abT && !__aiIntersects\(docT\.textFrames\[tf\]\.visibleBounds, abT\)/);
  });
  it("ai_modify_objects duplicates (count, offset) and sets overprint", () => {
    expect(AI).toMatch(/if \(params\.duplicate\) \{[\s\S]{0,500}lastD\.duplicate\(lastD, ElementPlacement\.PLACEBEFORE\)/);
    expect(AI).toMatch(/ovp\[ov\]\.fillOverprint = params\.fillOverprint/);
  });
  it("the logo package takes a PDF preset", () => {
    expect(AI).toMatch(/if \(params\.pdfPreset\) po\.pDFPreset = params\.pdfPreset;/);
  });
});
