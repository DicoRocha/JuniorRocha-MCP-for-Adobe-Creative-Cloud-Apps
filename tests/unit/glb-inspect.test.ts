import { describe, it, expect } from "vitest";
import { join } from "node:path";
import { inspectModel, imageSize } from "../../src/core/glb-inspect.js";

const FOX = join(process.cwd(), "tests", "fixtures", "modelos", "Fox.glb");

describe("ae_inspect_model (glTF reader)", () => {
  it("reads meshes, triangles, textures and animations of a real animated model", () => {
    const r = inspectModel(FOX);
    expect(r.format).toBe("glb");
    expect(r.meshes).toBe(1);
    expect(r.vertices).toBe(1728);
    expect(r.triangles).toBe(576);
    expect(r.skinned).toBe(true);
    expect(r.animations.map((a) => a.name)).toEqual(["Survey", "Walk", "Run"]);
    expect(r.animations.every((a) => a.seconds > 0)).toBe(true);
    expect(r.textures.length).toBe(1);
    expect(r.textures[0].width).toBeGreaterThan(0);
  });

  it("warns about several animations and centimetre-sized models", () => {
    const w = inspectModel(FOX).warnings.join(" ");
    expect(w).toMatch(/3 animations/);
    expect(w).toMatch(/centimetres/);
  });

  it("warns when the triangle limit is passed", () => {
    expect(inspectModel(FOX, { triangles: 100 }).warnings.join(" ")).toMatch(/triangles/);
  });

  it("reads PNG and JPEG sizes", () => {
    const png = Buffer.alloc(32);
    png.writeUInt32BE(0x89504e47, 0);
    png.writeUInt32BE(640, 16);
    png.writeUInt32BE(480, 20);
    expect(imageSize(png)).toEqual({ width: 640, height: 480 });
    const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x01, 0x2c, 0x02, 0x58, 0x03, 0, 0, 0, 0, 0, 0]);
    expect(imageSize(jpg)).toEqual({ width: 600, height: 300 });
  });
});
