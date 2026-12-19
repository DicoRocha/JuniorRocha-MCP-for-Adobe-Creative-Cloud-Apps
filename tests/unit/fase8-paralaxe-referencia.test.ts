import { describe, it, expect } from "vitest";
import * as fs from "node:fs";

const read = (f: string) => fs.readFileSync(f, "utf8");

describe("parallax, product label and layout reference (19/12/2026, tested live)", () => {
  const ae = read("src/extendscript/ae-handlers.jsx");
  const ps = read("src/extendscript/ps-handlers.jsx");
  const id = read("src/extendscript/id-handlers.jsx");
  const rt = read("src/extendscript/es3-runtime.jsx");

  it("After Effects parallax: shared overscan, depth of field on the focus plane, texts locked to the screen", () => {
    expect(ae).toContain('action === "ae.parallax"');
    expect(ae).toMatch(/overW = kMin < Infinity/);
    expect(ae).toMatch(/ADBE Camera Aperture"\)\.setValue\(\(typeof params\.blur === "number" \? params\.blur : 0\.5\) \* 200\)/);
    expect(ae).toMatch(/var fixed = tx\.fixo === true/);
    expect(ae).toMatch(/TL\.threeDLayer = !fixed/);
  });

  it("Photoshop planes: the sky grows under the skyline from blurred copies, not Content-Aware Fill", () => {
    expect(ps).toContain('action === "ps.recipe.parallaxPlanes"');
    expect(ps).toMatch(/applyGaussianBlur\(radii\[ri\]\)/);
    expect(ps).toMatch(/two more stacked copies/);
    expect(rt).toMatch(/"ps\.recipe\.parallaxPlanes": true/);
  });

  it("InDesign reference: opens a template as a hidden copy, sizes in pt, absolute page numbers for previews", () => {
    expect(id).toContain('action === "id.analyzeReference"');
    expect(id).toMatch(/app\.open\(arF, false\)/);
    expect(id).toMatch(/var size = toPt\(Number\(one\(aSize\[pi\]\)\)\)/);
    expect(id).toMatch(/jp\.pageString = "\+" \+ \(spx\.pages\[0\]\.documentOffset \+ 1\)/);
    expect(id).toMatch(/GlobalClashResolutionStrategy\.DO_NOT_LOAD_THE_STYLE/);
    expect(rt).toMatch(/params\.filePath && action === "id\.analyzeReference"/);
  });

  it("InDesign layout checks: stacking order from the spread by layer, groups and parent pages behind text", () => {
    expect(id).toMatch(/isPage \? container\.parent\.allPageItems : container\.allPageItems/);
    expect(id).toMatch(/rank\.sort\(function \(a, b\) \{ return a\.layer !== b\.layer/);
    expect(id).toMatch(/function __idFillBehind\(item, cx, cy\)/);
    expect(id).toMatch(/page\.masterPageItems/);
    expect(id).toMatch(/offGridIds\.length \+ " text frame\(s\) start between columns/);
  });
});
