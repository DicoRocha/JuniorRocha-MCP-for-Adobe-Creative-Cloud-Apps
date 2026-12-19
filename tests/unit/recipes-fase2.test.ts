import { describe, it, expect } from "vitest";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import {
  posterPlan,
  POSTER_STYLES,
  sceneShot,
  sceneExtras,
  PRODUCT_SCENES,
  checkMarketplace,
  MARKETPLACES,
  beforeAfterPlan,
  appScreenPlan,
  estimateHead,
  idPhotoGeometry,
  ID_PRESETS,
  sheetPositions,
  mmToPx,
  folderJobs,
  pageSize
} from "../../src/tools/photoshop/recipes-fase2.js";

const KNOWN = new Set(["solid", "gradient", "rect", "ellipse", "text", "image", "grain", "stripes", "glow", "reflection", "transform", "fx"]);

describe("poster plans", () => {
  it("every style gives a background first, a title, and only element types the builder knows", () => {
    for (const style of POSTER_STYLES) {
      const pg = posterPlan({ style, title: "Festival de Inverno", subtitle: "Música e comida", details: ["20 DEZ", "Praça Central"], cta: "Garanta já", imagePath: "C:/x.jpg", width: 1080, height: 1350 });
      expect(["solid", "gradient"]).toContain(pg.elements[0].type);
      expect(pg.elements.some((e) => e.name === "Titulo"), style).toBe(true);
      for (const e of pg.elements) expect(KNOWN.has(e.type), `${style}: ${e.type}`).toBe(true);
      for (const e of pg.elements) if (e.box) for (const v of e.box as number[]) expect(Number.isFinite(v)).toBe(true);
    }
  });

  it("text boxes stay inside the canvas, also at A3", () => {
    const size = pageSize("a3");
    for (const style of POSTER_STYLES) {
      const pg = posterPlan({ style, title: "Título", subtitle: "Sub", details: ["a"], cta: "Ir", ...size });
      for (const e of pg.elements.filter((x) => x.type === "text")) {
        const [x, y, w, h] = e.box as number[];
        expect(x >= 0 && y >= 0 && x + w <= size.width && y + h <= size.height, `${style} ${e.name}`).toBe(true);
      }
    }
  });

  it("boldType puts one word per line and the kit palette wins over the style's", () => {
    const pg = posterPlan({ style: "boldType", title: "grande venda", width: 1080, height: 1350, palette: { bg: "#123456", title: "Montserrat-Black" } });
    const t = pg.elements.find((e) => e.name === "Titulo")!;
    expect(t.text).toBe("GRANDE\nVENDA");
    expect(t.font).toBe("Montserrat-Black");
    expect(pg.elements[0].color).toBe("#123456");
  });

  it("styles without a photo still draw (no image element)", () => {
    const pg = posterPlan({ style: "darkPremium", title: "Só texto", width: 1080, height: 1350 });
    expect(pg.elements.some((e) => e.type === "image" || e.type === "reflection")).toBe(false);
  });
});

describe("product scenes", () => {
  it("each scene has shot settings and extras that refer to the Produto layer", () => {
    for (const s of PRODUCT_SCENES) {
      const shot = sceneShot(s);
      expect(shot.fill).toBeGreaterThan(0.4);
      const ex = sceneExtras(s, 1080, 1080, { x: 300, y: 250, width: 480, height: 600 }, "#C9A45C");
      expect(ex.length).toBeGreaterThan(0);
      for (const e of ex) expect(KNOWN.has(e.type)).toBe(true);
    }
    expect(sceneExtras("premiumHalo", 1080, 1080, { x: 0, y: 0, width: 10, height: 10 }, "#FFFFFF").some((e) => e.type === "reflection")).toBe(true);
    expect(sceneExtras("floatingSplash", 1080, 1080, { x: 0, y: 0, width: 10, height: 10 }, "#FFFFFF", "C:/splash.png").some((e) => e.name === "Splash")).toBe(true);
  });
});

describe("marketplace rules", () => {
  it("checks the product share of the frame", () => {
    expect(checkMarketplace("amazon", 2000, { width: 1000, height: 1740 }).ok).toBe(true);
    const low = checkMarketplace("amazon", 2000, { width: 900, height: 1500 });
    expect(low.ok).toBe(false);
    expect(low.issues[0]).toMatch(/85/);
    expect(checkMarketplace("shopee", 1024, { width: 600, height: 820 }).ok).toBe(true);
    expect(MARKETPLACES.mercadolivre.size).toBeGreaterThanOrEqual(1200);
  });
});

describe("before/after and app screens", () => {
  it("split mode clips the after photo to the right half", () => {
    const pg = beforeAfterPlan({ before: "a.jpg", after: "b.jpg", layout: "split", width: 1080, height: 1080, labels: ["Antes", "Depois"], labelColor: "#111111", labelText: "#FFFFFF", divider: "#FFFFFF", font: "ArialMT", showLabels: true });
    const after = pg.elements.find((e) => e.name === "Depois")!;
    expect(after.frame).toEqual([540, 0, 540, 1080]);
    expect(after.box).toEqual([0, 0, 1080, 1080]);
  });

  it("app screen uses the store size and keeps the device inside the width", () => {
    const pg = appScreenPlan({ platform: "ios69", screenshot: "s.png", headline: "Organize tudo", bg: "#FFFFFF", text: "#111111", text2: "#555555", device: "#111111", font: { title: "Arial-BoldMT", body: "ArialMT" }, index: 3 });
    expect([pg.width, pg.height]).toEqual([1320, 2868]);
    expect(pg.name).toBe("tela_03_ios69");
    const dev = pg.elements.find((e) => e.name === "Aparelho")!;
    expect((dev.x as number) + (dev.w as number)).toBeLessThanOrEqual(1320);
    expect(() => appScreenPlan({ platform: "nokia", screenshot: "s", bg: "#FFFFFF", text: "#000000", text2: "#000000", device: "#000000", font: { title: "a", body: "b" }, index: 1 })).toThrow(/platform/);
  });
});

describe("ID photo", () => {
  // rows measured live on a synthetic portrait (18/12/2026): head 330..~900, neck 912..1060, shoulders below
  const rows: Array<[number, number, number]> = [
    [341, 523, 678], [362, 476, 725], [383, 447, 754], [404, 428, 773], [425, 415, 786], [446, 405, 796], [468, 400, 801], [489, 399, 802], [510, 402, 799], [531, 408, 793],
    [552, 418, 783], [573, 417, 784], [595, 413, 788], [616, 411, 790], [637, 409, 791], [658, 409, 791], [679, 410, 791], [700, 412, 788], [722, 416, 785], [743, 420, 780],
    [764, 426, 774], [785, 434, 767], [806, 443, 757], [827, 455, 745], [849, 470, 730], [870, 488, 712], [891, 511, 689], [912, 519, 682], [933, 519, 682], [954, 519, 682],
    [976, 519, 682], [997, 519, 682], [1018, 519, 682], [1039, 519, 682], [1060, 519, 682], [1081, 445, 756], [1103, 402, 798], [1124, 360, 841], [1145, 317, 883], [1166, 276, 924]
  ];

  it("finds the crown, the chin above the neck and the head centre", () => {
    const h = estimateHead(rows);
    expect(h.estimated).toBe(false);
    expect(h.crown).toBe(341);
    expect(h.chin).toBeGreaterThan(860);
    expect(h.chin).toBeLessThan(925);
    expect(Math.round(h.centerX)).toBe(601);
    expect(h.neckWidth).toBe(163);
  });

  it("falls back to an estimate when no neck shows", () => {
    const h = estimateHead(rows.slice(0, 12));
    expect(h.estimated).toBe(true);
  });

  it("geometry gives the print size and puts the head at the preset height", () => {
    const g = idPhotoGeometry({ crown: 330, chin: 900, centerX: 600 }, ID_PRESETS["35x45"], 300);
    expect([g.width, g.height]).toEqual([413, 531]);
    const headPx = (900 - 330) * g.scale;
    expect(Math.abs(headPx - mmToPx(34, 300))).toBeLessThan(2);
    expect(g.crop[2] - g.crop[0]).toBeCloseTo(413 / g.scale, 0);
  });

  it("sheet fits 3x4 copies on 10x15", () => {
    const s = sheetPositions(mmToPx(30, 300), mmToPx(40, 300), 300);
    expect(s.positions.length).toBe(9);
    for (const [x, y] of s.positions) expect(x >= 0 && y >= 0 && x + mmToPx(30, 300) <= s.width && y + mmToPx(40, 300) <= s.height).toBe(true);
  });
});

describe("folder batches", () => {
  it("never writes into the originals' folder and skips existing outputs", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "batch-"));
    const out = path.join(dir, "saida");
    fs.mkdirSync(out);
    for (const f of ["a.jpg", "b.PNG", "c.txt"]) fs.writeFileSync(path.join(dir, f), "x");
    fs.writeFileSync(path.join(out, "a_wm.jpg"), "x");
    expect(() => folderJobs({ inputFolder: dir, outputFolder: dir, format: "same" })).toThrow(/originals/);
    const { jobs, skipped } = folderJobs({ inputFolder: dir, outputFolder: out, format: "same", suffix: "_wm" });
    expect(jobs.map((j) => path.basename(j.output))).toEqual(["b_wm.png"]);
    expect(skipped.length).toBe(1);
    expect(folderJobs({ inputFolder: dir, outputFolder: out, format: "jpg", suffix: "_wm", overwrite: true }).jobs.map((j) => j.format)).toEqual(["jpg", "jpg"]);
  });
});
