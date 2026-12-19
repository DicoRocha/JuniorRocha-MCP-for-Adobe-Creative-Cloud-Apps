/**
 * Photoshop recipes of phase 2 (18/12/2026): sticker, poster in 8 styles, product scenes, marketplace images,
 * before/after, folder batches (watermark, mockup), ID photo, image stack and app-store screens.
 *
 * The layout recipes are planned here (pure functions, unit-tested) and drawn by one generic ExtendScript action,
 * ps.layout.build, which places fills, shapes, text fitted into boxes, images (cut out or clipped to a frame), glows,
 * window light, reflections and grain, all as editable layers. Source files are never saved.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import * as os from "node:os";
import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { BridgeRouter } from "../../core/bridge-router.js";
import { buildImageToolResponse, formatErrorResponse, formatSuccessResponse } from "../../core/image-helper.js";
import { FORMATS } from "../../core/formats.js";
import { resolveKit } from "../../core/brand-kit.js";
import { recipePreview } from "./recipes.js";
import { resolvePsFont } from "./index.js";

const HEX = /^#?[0-9a-f]{6}$/i;
const norm = (h: string) => (h.startsWith("#") ? h : `#${h}`).toUpperCase();

export type Box = [number, number, number, number];
export interface Element {
  type: string;
  name?: string;
  [k: string]: unknown;
}
export interface Page {
  name?: string;
  width?: number;
  height?: number;
  resolution?: number;
  documentName?: string;
  elements: Element[];
  outputPath?: string;
  psdPath?: string;
  format?: "png" | "jpg" | "webp";
  quality?: number;
  transparent?: boolean;
  close?: boolean;
}

/** Canvas sizes: the social formats of formats.ts plus print sizes at 300 ppi. */
export const PAGE_FORMATS: Record<string, { width: number; height: number; resolution: number }> = {
  ...Object.fromEntries(Object.entries(FORMATS).map(([k, f]) => [k, { width: f.width, height: f.height, resolution: 72 }])),
  a4: { width: 2480, height: 3508, resolution: 300 },
  a3: { width: 3508, height: 4961, resolution: 300 },
  a5: { width: 1748, height: 2480, resolution: 300 }
};

export function pageSize(format?: string, width?: number, height?: number): { width: number; height: number; resolution: number } {
  if (width && height) return { width, height, resolution: 72 };
  const f = PAGE_FORMATS[format ?? "feed4x5"];
  if (!f) throw new Error(`Unknown format '${format}'. Use one of: ${Object.keys(PAGE_FORMATS).join(", ")}, or width + height.`);
  return f;
}

// ------------------------------------------------------------------------------------------------ poster

export const POSTER_STYLES = ["boldType", "popColor", "retroPrint", "surreal3D", "splash", "darkPremium", "editorial", "monoMagazine"] as const;
export type PosterStyle = (typeof POSTER_STYLES)[number];

interface Palette {
  bg: string;
  bg2?: string;
  surface: string;
  text: string;
  text2: string;
  accent: string;
  accent2: string;
  title: string;
  body: string;
  label: string;
}

/** Each style's own palette and fonts (Windows fonts checked as installed); a brand kit or style family overrides them. */
export const POSTER_DEFAULTS: Record<PosterStyle, Palette> = {
  boldType: { bg: "#F2EFE8", surface: "#FFFFFF", text: "#111111", text2: "#3A3A3A", accent: "#E10600", accent2: "#111111", title: "Arial-Black", body: "ArialMT", label: "Arial-BoldMT" },
  popColor: { bg: "#FFD23F", surface: "#3A86FF", text: "#111111", text2: "#2B2B2B", accent: "#FF006E", accent2: "#FB5607", title: "Arial-Black", body: "ArialMT", label: "Arial-BoldMT" },
  retroPrint: { bg: "#F4E3C1", surface: "#FBF1DC", text: "#3A2416", text2: "#6B4A33", accent: "#B5441A", accent2: "#2A6F6B", title: "Georgia-Bold", body: "Georgia", label: "TrebuchetMS-Bold" },
  surreal3D: { bg: "#F9D7E6", bg2: "#BFD7FF", surface: "#FFFFFF", text: "#2B2140", text2: "#4E4366", accent: "#7B5CFF", accent2: "#FF8FB1", title: "SegoeUI-Semibold", body: "SegoeUI", label: "SegoeUI-Semibold" },
  splash: { bg: "#0B0614", surface: "#1A1030", text: "#FFFFFF", text2: "#B9AEDB", accent: "#FF2BD6", accent2: "#00E5FF", title: "Impact", body: "ArialMT", label: "Arial-BoldMT" },
  darkPremium: { bg: "#2A2A30", bg2: "#050507", surface: "#1A1A1A", text: "#F5F1E8", text2: "#BDB6A8", accent: "#C9A45C", accent2: "#8C7A55", title: "PalatinoLinotype-Roman", body: "SegoeUI-Light", label: "SegoeUI-Light" },
  editorial: { bg: "#F7F4EE", surface: "#FFFFFF", text: "#161616", text2: "#4A4A4A", accent: "#B3261E", accent2: "#161616", title: "Georgia-Bold", body: "Georgia", label: "SegoeUI-Semibold" },
  monoMagazine: { bg: "#F2F2F2", surface: "#FFFFFF", text: "#121212", text2: "#5E5E5E", accent: "#000000", accent2: "#FFFFFF", title: "Georgia-Bold", body: "ArialMT", label: "Arial-BoldMT" }
};

export interface PosterInput {
  style: PosterStyle;
  title: string;
  subtitle?: string;
  details?: string[];
  cta?: string;
  imagePath?: string;
  /** false: place the photo whole (photos with no clear subject make Photoshop stop on an alert). */
  cutout?: boolean;
  splashPath?: string;
  width: number;
  height: number;
  resolution?: number;
  palette?: Partial<Palette>;
  name?: string;
}

/** Element list of a poster in one of the 8 styles. Pure: the same input gives the same layers. */
export function posterPlan(p: PosterInput): Page {
  const c: Palette = { ...POSTER_DEFAULTS[p.style], ...(p.palette ?? {}) };
  const W = p.width, H = p.height;
  const u = W / 1080;
  const m = Math.round(W * 0.07);
  const r = (v: number) => Math.round(v);
  const els: Element[] = [];
  const title = (box: Box, o: Record<string, unknown> = {}): Element => ({ type: "text", name: "Titulo", text: p.title, font: c.title, color: c.text, size: r(120 * u), minSize: r(28 * u), box, ...o });
  const sub = (box: Box, o: Record<string, unknown> = {}): Element | null =>
    p.subtitle ? { type: "text", name: "Subtitulo", text: p.subtitle, font: c.label, color: c.text2, size: r(46 * u), minSize: r(18 * u), box, ...o } : null;
  const det = (box: Box, o: Record<string, unknown> = {}): Element | null =>
    p.details?.length ? { type: "text", name: "Detalhes", text: p.details.join("\n"), font: c.body, color: c.text2, size: r(30 * u), minSize: r(14 * u), box, wrap: false, leading: 1.35, ...o } : null;
  const ctaPill = (cx: number, y: number, fill: string, ink: string): Element[] => {
    if (!p.cta) return [];
    const w = r(Math.min(W - 2 * m, Math.max(320 * u, p.cta.length * 26 * u))), h = r(84 * u);
    const box: Box = [r(cx - w / 2), r(y), w, h];
    return [
      { type: "rect", name: "CTA fundo", x: box[0], y: box[1], w, h, radius: r(h / 2), color: fill },
      { type: "text", name: "CTA", text: p.cta.toUpperCase(), font: c.label, color: ink, size: r(34 * u), minSize: r(14 * u), box: [box[0] + r(24 * u), box[1] + r(18 * u), w - r(48 * u), h - r(36 * u)], align: "center", valign: "middle", tracking: 80 }
    ];
  };
  // Photoshop's Remove Background stops on a modal alert when the photo has no clear subject (landscape): cutout: false.
  const cut = p.cutout === false ? undefined : "removeBackground";
  const push = (...e: Array<Element | null>) => {
    for (const x of e) if (x) els.push(x);
  };

  switch (p.style) {
    case "boldType": {
      push({ type: "solid", name: "Fundo", color: c.bg });
      if (p.imagePath) push({ type: "image", name: "Imagem", path: p.imagePath, cutout: cut, cutEdge: "anchor", box: [r(W * 0.42), r(H * 0.36), r(W * 0.58 - m), r(H * 0.5)], fit: "contain", align: { x: 1, y: 1 } });
      push(title([m, m, W - 2 * m, r(H * 0.6)], { text: p.title.toUpperCase().split(/\s+/).join("\n"), size: r(400 * u), grow: 3, leading: 0.86, tracking: -20, wrap: false }));
      // With a photo in the lower right (a portrait reaches the bottom edge), every text keeps to the left column.
      const img = !!p.imagePath;
      const colW = img ? r(W * 0.4 - m) : W - 2 * m;
      const y0 = img ? 0.64 : 0.7;
      push({ type: "rect", name: "Barra", x: m, y: r(H * y0), w: r(W * 0.18), h: r(16 * u), color: c.accent });
      push(sub([m, r(H * (y0 + 0.03)), colW, r(H * 0.1)], { color: c.text, size: r(54 * u) }));
      push(det([m, r(H * (y0 + 0.15)), Math.min(colW, r(W * 0.55)), r(H * 0.09)]));
      if (p.cta) push({ type: "text", name: "CTA", text: p.cta.toUpperCase(), font: c.label, color: c.accent, size: r(36 * u), box: img ? [m, r(H * 0.89), colW, r(H * 0.05)] : [r(W * 0.6), r(H * 0.88), r(W * 0.4 - m), r(H * 0.05)], align: img ? "left" : "right", valign: "bottom" });
      break;
    }
    case "popColor": {
      push({ type: "solid", name: "Fundo", color: c.bg });
      push({ type: "ellipse", name: "Circulo", x: r(W * 0.1), y: r(H * 0.1), w: r(W * 0.8), h: r(W * 0.8), color: c.surface });
      push({ type: "ellipse", name: "Bolinha", x: r(W * 0.7), y: r(H * 0.06), w: r(W * 0.2), h: r(W * 0.2), color: c.accent });
      push({ type: "ellipse", name: "Bolinha 2", x: r(W * 0.06), y: r(H * 0.52), w: r(W * 0.12), h: r(W * 0.12), color: c.accent2 });
      if (p.imagePath) push({ type: "image", name: "Imagem", path: p.imagePath, cutout: cut, cutEdge: "clip", clipTo: { shape: "ellipse", box: [r(W * 0.1), r(H * 0.1), r(W * 0.8), r(W * 0.8)] }, box: [r(W * 0.14), r(H * 0.1), r(W * 0.72), r(H * 0.54)], fit: "contain", align: { x: 0.5, y: 1 }, fx: [{ type: "dropShadow", opacity: 30, distance: r(14 * u), size: r(28 * u) }] });
      push(title([m, r(H * 0.665), W - 2 * m, r(H * 0.14)], { text: p.title.toUpperCase(), size: r(170 * u), grow: 2, align: "center", valign: "middle", leading: 0.92 }));
      push(sub([m, r(H * 0.825), W - 2 * m, r(H * 0.045)], { align: "center", color: c.text }));
      push(...ctaPill(W / 2, H * 0.885, c.accent, "#FFFFFF"));
      break;
    }
    case "retroPrint": {
      push({ type: "solid", name: "Fundo", color: c.bg });
      push({ type: "rect", name: "Moldura", x: r(m / 2), y: r(m / 2), w: W - m, h: H - m, color: c.bg, fx: [{ type: "stroke", size: Math.max(2, r(6 * u)), position: "inside", color: c.text }] });
      const d = r(W * 0.62);
      const cy = r(H * 0.24);
      push({ type: "ellipse", name: "Sol", x: r((W - d) / 2 + 18 * u), y: cy + r(18 * u), w: d, h: d, color: c.accent2 });
      if (p.imagePath) push({ type: "image", name: "Imagem", path: p.imagePath, box: [r((W - d) / 2), cy, d, d], clipShape: "ellipse", fit: "cover", focus: "subject" });
      else push({ type: "ellipse", name: "Sol frente", x: r((W - d) / 2), y: cy, w: d, h: d, color: c.accent });
      push(title([r(m * 1.2), r(m * 1.3), W - r(2.4 * m), r(H * 0.12)], { text: p.title.toUpperCase(), align: "center", valign: "middle", tracking: 60, grow: 2 }));
      push(sub([m, cy + d + r(50 * u), W - 2 * m, r(H * 0.08)], { align: "center", font: c.body, color: c.text, size: r(52 * u) }));
      push(det([m, r(H * 0.85), W - 2 * m, r(H * 0.07)], { text: (p.details ?? []).join("  ·  ").toUpperCase(), font: c.label, align: "center", tracking: 150, size: r(26 * u) }));
      push({ type: "grain", amount: 10, size: 0.8, opacity: 45 });
      break;
    }
    case "surreal3D": {
      push({ type: "gradient", name: "Fundo", from: c.bg, to: c.bg2 ?? c.surface, style: "linear" });
      const sphere = (name: string, x: number, y: number, d: number, col: string): Element => ({
        type: "ellipse",
        name,
        x: r(x),
        y: r(y),
        w: r(d),
        h: r(d),
        color: col,
        fx: [
          { type: "gradientOverlay", from: "#FFFFFF", to: col, style: "radial", scale: 140, fromOpacity: 85, toOpacity: 100, blendMode: "normal" },
          { type: "dropShadow", opacity: 22, distance: r(30 * u), size: r(60 * u), angle: 110 }
        ]
      });
      push(sphere("Esfera 1", W * 0.62, H * 0.16, W * 0.3, c.accent), sphere("Esfera 2", W * 0.08, H * 0.56, W * 0.2, c.accent2), sphere("Esfera 3", W * 0.78, H * 0.62, W * 0.12, c.surface));
      if (p.imagePath) {
        push({ type: "glow", name: "Sombra flutuando", skipIfCut: true, x: r(W * 0.3), y: r(H * 0.72), w: r(W * 0.4), h: r(H * 0.035), color: c.text, blur: r(30 * u), opacity: 30, mode: "multiply" });
        push({ type: "image", name: "Imagem", path: p.imagePath, cutout: cut, box: [r(W * 0.2), r(H * 0.24), r(W * 0.6), r(H * 0.42)], fit: "contain" });
      }
      push(title([m, r(H * 0.06), W - 2 * m, r(H * 0.13)], { align: "center", valign: "middle", tracking: -10, grow: 2 }));
      push(sub([m, r(H * 0.8), W - 2 * m, r(H * 0.06)], { align: "center" }));
      push(det([m, r(H * 0.87), W - 2 * m, r(H * 0.07)], { align: "center" }));
      break;
    }
    case "splash": {
      push({ type: "solid", name: "Fundo", color: c.bg });
      push({ type: "glow", name: "Brilho", x: r(W * 0.15), y: r(H * 0.15), w: r(W * 0.7), h: r(H * 0.5), color: c.accent, blur: r(140 * u), opacity: 55 });
      if (p.splashPath) push({ type: "image", name: "Splash", path: p.splashPath, box: [r(W * 0.05), r(H * 0.08), r(W * 0.9), r(H * 0.66)], fit: "contain" });
      else {
        const drops: Array<[number, number, number, string]> = [
          [0.18, 0.2, 0.16, c.accent], [0.7, 0.14, 0.12, c.accent2], [0.78, 0.48, 0.07, c.accent], [0.1, 0.52, 0.06, c.accent2], [0.5, 0.06, 0.05, c.accent], [0.3, 0.62, 0.04, c.accent2]
        ];
        drops.forEach(([x, y, d, col], i) => push({ type: "ellipse", name: `Gota ${i + 1}`, x: r(W * x), y: r(H * y), w: r(W * d), h: r(W * d), color: col }));
      }
      if (p.imagePath) push({ type: "image", name: "Imagem", path: p.imagePath, cutout: cut, box: [r(W * 0.12), r(H * 0.12), r(W * 0.76), r(H * 0.58)], fit: "contain", fx: [{ type: "dropShadow", opacity: 45, distance: r(18 * u), size: r(40 * u) }] });
      push(title([m, r(H * 0.72), W - 2 * m, r(H * 0.13)], { text: p.title.toUpperCase(), size: r(220 * u), grow: 2, align: "center", valign: "middle", color: c.text }));
      push({ type: "transform", layer: "Titulo", rotate: -4 });
      push(sub([m, r(H * 0.875), W - 2 * m, r(H * 0.05)], { align: "center", color: c.accent2 }));
      push(det([m, r(H * 0.93), W - 2 * m, r(H * 0.04)], { align: "center", text: (p.details ?? []).join("  ·  ") }));
      break;
    }
    case "darkPremium": {
      push({ type: "gradient", name: "Fundo", from: c.bg, to: c.bg2 ?? "#050507", style: "radial" });
      push({ type: "glow", name: "Halo", x: r(W * 0.25), y: r(H * 0.25), w: r(W * 0.5), h: r(W * 0.5), color: c.accent, blur: r(120 * u), opacity: 55 });
      if (p.imagePath) {
        push({ type: "image", name: "Imagem", path: p.imagePath, cutout: cut, box: [r(W * 0.28), r(H * 0.27), r(W * 0.44), r(H * 0.44)], fit: "contain", align: { x: 0.5, y: 1 } });
        push({ type: "reflection", layer: "Imagem", opacity: 22, gap: 0 });
      }
      push(title([m, r(H * 0.07), W - 2 * m, r(H * 0.15)], { align: "center", valign: "middle", tracking: 40, size: r(96 * u) }));
      push({ type: "rect", name: "Fio", x: r(W * 0.3), y: r(H * 0.8), w: r(W * 0.4), h: Math.max(1, r(2 * u)), color: c.accent });
      push(sub([m, r(H * 0.82), W - 2 * m, r(H * 0.05)], { text: (p.subtitle ?? "").toUpperCase(), align: "center", tracking: 220, size: r(28 * u), color: c.text2 }));
      push(det([m, r(H * 0.88), W - 2 * m, r(H * 0.06)], { align: "center", tracking: 120, size: r(24 * u) }));
      push(...ctaPill(W / 2, H * 0.935 - 84 * u, c.accent, c.bg2 ?? "#050507"));
      push({ type: "grain", amount: 6, size: 0.5, opacity: 30 });
      break;
    }
    case "editorial": {
      push({ type: "solid", name: "Fundo", color: c.bg });
      if (p.imagePath) push({ type: "image", name: "Imagem", path: p.imagePath, box: [m, m, W - 2 * m, r(H * 0.54)], clipShape: "rect", fit: "cover", focus: "subject" });
      else push({ type: "rect", name: "Bloco", x: m, y: m, w: W - 2 * m, h: r(H * 0.54), color: c.accent });
      push(sub([m, r(H * 0.6), W - 2 * m, r(H * 0.035)], { text: (p.subtitle ?? "").toUpperCase(), color: c.accent, size: r(26 * u), tracking: 160 }));
      push(title([m, r(H * 0.645), W - 2 * m, r(H * 0.19)], { size: r(118 * u), leading: 1.02, valign: "top" }));
      push({ type: "rect", name: "Fio", x: m, y: r(H * 0.86), w: W - 2 * m, h: Math.max(1, r(2 * u)), color: c.text });
      push(det([m, r(H * 0.875), r(W * 0.6), r(H * 0.08)]));
      if (p.cta) push({ type: "text", name: "CTA", text: p.cta, font: c.label, color: c.accent, size: r(30 * u), box: [r(W * 0.62), r(H * 0.875), r(W * 0.38 - m), r(H * 0.05)], align: "right" });
      break;
    }
    case "monoMagazine": {
      const onPhoto = !!p.imagePath;
      push({ type: "solid", name: "Fundo", color: c.bg });
      if (p.imagePath) {
        push({ type: "image", name: "Imagem", path: p.imagePath, box: [0, 0, W, H], fit: "cover", focus: "subject", bw: true });
        // Darkens the photo a little so the white type reads on light pictures too.
        push({ type: "rect", name: "Escurecer", x: 0, y: 0, w: W, h: H, color: "#000000", opacity: 32, blendMode: "multiply" });
      }
      push(title([r(m * 0.6), r(m * 0.45), W - r(1.2 * m), r(H * 0.17)], { text: p.title.toUpperCase(), grow: 3, align: "center", valign: "top", leading: 0.9, tracking: -10, color: onPhoto ? "#FFFFFF" : c.text }));
      push(sub([m, r(H * 0.58), r(W * 0.5), r(H * 0.12)], { text: (p.subtitle ?? "").toUpperCase(), color: onPhoto ? "#FFFFFF" : c.text, size: r(48 * u), leading: 1.05 }));
      push(det([m, r(H * 0.72), r(W * 0.45), r(H * 0.14)], { color: onPhoto ? "#E6E6E6" : c.text2 }));
      if (p.cta) {
        push({ type: "rect", name: "Selo fundo", x: m, y: r(H * 0.9), w: r(W * 0.34), h: r(60 * u), color: onPhoto ? "#FFFFFF" : c.text });
        push({ type: "text", name: "Selo", text: p.cta.toUpperCase(), font: c.label, color: onPhoto ? "#000000" : "#FFFFFF", size: r(26 * u), box: [m + r(16 * u), r(H * 0.9) + r(14 * u), r(W * 0.34) - r(32 * u), r(32 * u)], align: "center", valign: "middle", tracking: 120 });
      }
      push({ type: "grain", amount: 5, size: 0.5, opacity: 25 });
      break;
    }
  }
  return { name: p.name ?? `poster_${p.style}`, width: W, height: H, resolution: p.resolution ?? 72, elements: els };
}

// ------------------------------------------------------------------------------------------------ product scene

export const PRODUCT_SCENES = ["flatLay", "floatingSplash", "windowShadow", "premiumHalo"] as const;
export type ProductScene = (typeof PRODUCT_SCENES)[number];

/** Settings of ps.recipe.productShot for each scene (background, where the product sits, shadow). */
export function sceneShot(scene: ProductScene, background?: string): { background: string; backgroundStyle: "solid" | "gradient"; anchor: "floor" | "center"; fill: number; shadow: "contact" | "none" } {
  switch (scene) {
    case "flatLay":
      return { background: background ?? "#EDE7DF", backgroundStyle: "solid", anchor: "center", fill: 0.62, shadow: "none" };
    case "floatingSplash":
      return { background: background ?? "#DCEBFF", backgroundStyle: "gradient", anchor: "center", fill: 0.55, shadow: "none" };
    case "windowShadow":
      return { background: background ?? "#E9DFD1", backgroundStyle: "solid", anchor: "floor", fill: 0.6, shadow: "contact" };
    case "premiumHalo":
      return { background: background ?? "#0B0B0D", backgroundStyle: "gradient", anchor: "center", fill: 0.52, shadow: "none" };
  }
}

/** Layers added over the product shot to make the scene. product = the product's box in the new document. */
export function sceneExtras(scene: ProductScene, W: number, H: number, product: { x: number; y: number; width: number; height: number }, accent: string, splashPath?: string): Element[] {
  const S = Math.min(W, H);
  const r = (v: number) => Math.round(v);
  const cx = product.x + product.width / 2;
  const bottom = product.y + product.height;
  switch (scene) {
    case "flatLay":
      return [
        { type: "fx", layer: "Produto", fx: [{ type: "dropShadow", opacity: 28, distance: r(S * 0.012), size: r(S * 0.035), angle: 120 }] },
        { type: "grain", amount: 4, size: 0.5, opacity: 25 }
      ];
    case "floatingSplash": {
      const e: Element[] = [];
      e.push({ type: "glow", name: "Brilho", x: r(cx - product.width * 0.8), y: r(product.y - product.height * 0.1), w: r(product.width * 1.6), h: r(product.height * 1.2), color: accent, blur: r(S * 0.08), opacity: 45, below: "Produto" });
      if (splashPath) e.push({ type: "image", name: "Splash", path: splashPath, box: [r(cx - product.width * 1.1), r(product.y - product.height * 0.15), r(product.width * 2.2), r(product.height * 1.3)], fit: "contain", below: "Produto" });
      else {
        const drops: Array<[number, number, number]> = [[-0.75, 0.1, 0.09], [0.7, 0.05, 0.07], [0.85, 0.55, 0.05], [-0.9, 0.65, 0.04], [-0.55, 0.9, 0.035], [0.55, 0.95, 0.03]];
        drops.forEach(([dx, dy, d], i) =>
          e.push({ type: "ellipse", name: `Gota ${i + 1}`, x: r(cx + dx * product.width - (S * d) / 2), y: r(product.y + dy * product.height), w: r(S * d), h: r(S * d), color: accent, opacity: 85, fx: [{ type: "innerGlow", color: "#FFFFFF", opacity: 55, size: r(S * d * 0.25), source: "center", blendMode: "screen" }] })
        );
      }
      e.push({ type: "glow", name: "Sombra", x: r(cx - product.width * 0.35), y: r(Math.min(H - S * 0.06, bottom + H * 0.07)), w: r(product.width * 0.7), h: r(S * 0.03), color: "#000000", blur: r(S * 0.025), opacity: 30, mode: "multiply", below: "Produto" });
      e.push({ type: "transform", layer: "Produto", rotate: -8 });
      return e;
    }
    case "windowShadow":
      return [
        { type: "stripes", name: "Sombra de janela", angle: -32, count: 4, ratio: 0.38, blur: r(S * 0.015), opacity: 22 },
        { type: "glow", name: "Luz quente", x: r(-W * 0.2), y: r(-H * 0.2), w: r(W * 0.9), h: r(H * 0.8), color: "#FFD9A0", blur: r(S * 0.15), opacity: 25 }
      ];
    case "premiumHalo":
      return [
        { type: "glow", name: "Halo", x: r(cx - product.width * 0.8), y: r(product.y - product.height * 0.05), w: r(product.width * 1.6), h: r(product.height * 1.1), color: accent, blur: r(S * 0.09), opacity: 55, below: "Produto" },
        { type: "reflection", layer: "Produto", opacity: 22, gap: 0 }
      ];
  }
}

// ------------------------------------------------------------------------------------------------ marketplaces

/** Main-image rules per marketplace (checked 18/12/2026; the marketplaces change them: re-check the help pages). */
export const MARKETPLACES = {
  mercadolivre: { label: "Mercado Livre", size: 1200, fill: 0.8, minFill: 0.5, maxFill: 0.95, minSize: 1200, maxMB: 10, rules: "fundo branco puro, sem texto, logo, marca d'água, borda ou montagem; produto centralizado ocupando ~50–80 %; 1200 px ou mais (2000 ideal)" },
  shopee: { label: "Shopee", size: 1024, fill: 0.8, minFill: 0.7, maxFill: 0.98, minSize: 500, maxMB: 2, rules: "capa 1:1 com fundo branco, sem marca d'água; produto em pelo menos 70 % do quadro; 500 px mínimo (1024 recomendado); até 2 MB" },
  amazon: { label: "Amazon", size: 2000, fill: 0.87, minFill: 0.85, maxFill: 1, minSize: 1000, maxMB: 10, rules: "fundo branco puro (RGB 255), só o produto, sem texto, logo ou selos; produto em 85 % ou mais do quadro; lado maior 1000 px ou mais (1600+ para zoom)" }
} as const;
export type Marketplace = keyof typeof MARKETPLACES;

export function checkMarketplace(m: Marketplace, size: number, product: { width: number; height: number }): { ok: boolean; fill: number; issues: string[] } {
  const spec = MARKETPLACES[m];
  const fill = Math.round(Math.max(product.width, product.height) / size * 1000) / 1000;
  const issues: string[] = [];
  if (size < spec.minSize) issues.push(`tamanho ${size} px abaixo do mínimo ${spec.minSize} px`);
  if (fill < spec.minFill) issues.push(`produto ocupa ${Math.round(fill * 100)} %, abaixo de ${Math.round(spec.minFill * 100)} %`);
  if (fill > spec.maxFill) issues.push(`produto ocupa ${Math.round(fill * 100)} %, encostando na borda`);
  return { ok: issues.length === 0, fill, issues };
}

/** Secondary info card (benefits): allowed from the 2nd image on, never as the main image. */
export function infoCardPlan(o: { size: number; imagePath: string; headline?: string; benefits: string[]; accent: string; text: string; font: { title: string; body: string } }): Page {
  const W = o.size, u = W / 1200, m = Math.round(60 * u);
  const r = (v: number) => Math.round(v);
  const els: Element[] = [{ type: "solid", name: "Fundo", color: "#FFFFFF" }];
  els.push({ type: "image", name: "Produto", path: o.imagePath, box: [m, r(170 * u), r(W * 0.46), W - r(230 * u)], fit: "contain" });
  if (o.headline) els.push({ type: "text", name: "Titulo", text: o.headline, font: o.font.title, color: o.text, size: r(70 * u), minSize: r(28 * u), box: [m, m, W - 2 * m, r(90 * u)], align: "center", valign: "middle" });
  const n = Math.max(1, o.benefits.length);
  const top = r(220 * u), step = Math.min(r(170 * u), Math.floor((W - top - m) / n));
  o.benefits.forEach((b, i) => {
    const y = top + i * step;
    els.push({ type: "ellipse", name: `Marcador ${i + 1}`, x: r(W * 0.53), y: y + r(10 * u), w: r(30 * u), h: r(30 * u), color: o.accent });
    els.push({ type: "text", name: `Beneficio ${i + 1}`, text: b, font: o.font.body, color: o.text, size: r(40 * u), minSize: r(20 * u), box: [r(W * 0.53 + 50 * u), y, r(W * 0.47 - 50 * u) - m, step - r(30 * u)], valign: "top", leading: 1.2 });
  });
  return { name: "info", width: W, height: W, resolution: 72, elements: els };
}

// ------------------------------------------------------------------------------------------------ before / after

export function beforeAfterPlan(o: { before: string; after: string; layout: "sideBySide" | "split" | "stacked"; width: number; height: number; labels: [string, string]; labelColor: string; labelText: string; divider: string; font: string; showLabels: boolean }): Page {
  const { width: W, height: H } = o;
  const u = Math.min(W, H) / 1080, m = Math.round(36 * u);
  const r = (v: number) => Math.round(v);
  const els: Element[] = [{ type: "solid", name: "Fundo", color: "#FFFFFF" }];
  const label = (txt: string, x: number, y: number, name: string) => {
    const w = r(Math.max(200 * u, txt.length * 30 * u + 60 * u)), h = r(66 * u);
    els.push({ type: "rect", name: `${name} fundo`, x: r(x), y: r(y), w, h, radius: r(h / 2), color: o.labelColor, opacity: 85 });
    els.push({ type: "text", name, text: txt.toUpperCase(), font: o.font, color: o.labelText, size: r(30 * u), minSize: r(12 * u), box: [r(x + 24 * u), r(y + 16 * u), w - r(48 * u), h - r(32 * u)], align: "center", valign: "middle", tracking: 120 });
    return w;
  };
  if (o.layout === "split") {
    els.push({ type: "image", name: "Antes", path: o.before, box: [0, 0, W, H], fit: "cover", focus: "subject" });
    els.push({ type: "image", name: "Depois", path: o.after, box: [0, 0, W, H], frame: [r(W / 2), 0, W - r(W / 2), H], clipShape: "rect", fit: "cover", focus: "previous" });
    els.push({ type: "rect", name: "Divisor", x: r(W / 2 - 3 * u), y: 0, w: Math.max(2, r(6 * u)), h: H, color: o.divider });
    const d = r(84 * u);
    els.push({ type: "ellipse", name: "Alca", x: r(W / 2 - d / 2), y: r(H / 2 - d / 2), w: d, h: d, color: o.divider, fx: [{ type: "dropShadow", opacity: 30, distance: r(4 * u), size: r(12 * u) }] });
    els.push({ type: "text", name: "Setas", text: "\u2039 \u203A", font: o.font, color: "#222222", size: r(44 * u), box: [r(W / 2 - d / 2 + 10 * u), r(H / 2 - d / 2 + 14 * u), d - r(20 * u), d - r(28 * u)], align: "center", valign: "middle" });
    if (o.showLabels) {
      label(o.labels[0], m, H - m - 66 * u, "Rotulo antes");
      const w = Math.max(200 * u, o.labels[1].length * 30 * u + 60 * u);
      label(o.labels[1], W - m - w, H - m - 66 * u, "Rotulo depois");
    }
  } else {
    const side = o.layout === "sideBySide";
    const b1: Box = side ? [0, 0, r(W / 2), H] : [0, 0, W, r(H / 2)];
    const b2: Box = side ? [r(W / 2), 0, W - r(W / 2), H] : [0, r(H / 2), W, H - r(H / 2)];
    els.push({ type: "image", name: "Antes", path: o.before, box: b1, clipShape: "rect", fit: "cover", focus: "subject" });
    els.push({ type: "image", name: "Depois", path: o.after, box: b2, clipShape: "rect", fit: "cover", focus: "previous" });
    els.push(side ? { type: "rect", name: "Divisor", x: r(W / 2 - 3 * u), y: 0, w: Math.max(2, r(6 * u)), h: H, color: o.divider } : { type: "rect", name: "Divisor", x: 0, y: r(H / 2 - 3 * u), w: W, h: Math.max(2, r(6 * u)), color: o.divider });
    if (o.showLabels) {
      label(o.labels[0], b1[0] + m, b1[1] + b1[3] - m - 66 * u, "Rotulo antes");
      label(o.labels[1], b2[0] + m, b2[1] + b2[3] - m - 66 * u, "Rotulo depois");
    }
  }
  return { name: "antes_depois", width: W, height: H, resolution: 72, elements: els };
}

// ------------------------------------------------------------------------------------------------ app screens

/** Store screenshot sizes (portrait). App Store accepts 1320x2868 / 1290x2796 / 1260x2736 for 6.9"; no alpha. */
export const APP_SCREEN_SIZES: Record<string, { width: number; height: number; label: string }> = {
  ios69: { width: 1320, height: 2868, label: "App Store iPhone 6,9\"" },
  ios65: { width: 1284, height: 2778, label: "App Store iPhone 6,5\"" },
  ipad13: { width: 2064, height: 2752, label: "App Store iPad 13\"" },
  android: { width: 1080, height: 1920, label: "Google Play telefone 9:16" }
};

export function appScreenPlan(o: { platform: string; screenshot: string; headline?: string; subline?: string; bg: string; bg2?: string; text: string; text2: string; device: string; font: { title: string; body: string }; index: number; screenAspect?: number }): Page {
  const size = APP_SCREEN_SIZES[o.platform];
  if (!size) throw new Error(`Unknown platform '${o.platform}'. Use: ${Object.keys(APP_SCREEN_SIZES).join(", ")}.`);
  const { width: W, height: H } = size;
  const u = W / 1080, m = Math.round(W * 0.07);
  const r = (v: number) => Math.round(v);
  const els: Element[] = [o.bg2 ? { type: "gradient", name: "Fundo", from: o.bg, to: o.bg2, style: "linear" } : { type: "solid", name: "Fundo", color: o.bg }];
  const tablet = o.platform === "ipad13";
  const aspect = o.screenAspect ?? (tablet ? 4 / 3 : 19.5 / 9);
  let dw = W * (tablet ? 0.8 : 0.78);
  let dh = dw * aspect;
  const top = H * 0.24;
  const maxH = H * 0.86 - top + H * 0.1; // the device may run off the bottom edge a little
  if (dh > maxH) {
    dh = maxH;
    dw = dh / aspect;
  }
  const dx = (W - dw) / 2, bezel = dw * 0.028;
  els.push({ type: "rect", name: "Aparelho", x: r(dx), y: r(top), w: r(dw), h: r(dh), radius: r(dw * (tablet ? 0.05 : 0.13)), color: o.device, fx: [{ type: "dropShadow", opacity: 35, distance: r(24 * u), size: r(60 * u), angle: 90 }] });
  els.push({ type: "image", name: "Tela", path: o.screenshot, box: [r(dx + bezel), r(top + bezel), r(dw - 2 * bezel), r(dh - 2 * bezel)], clipShape: "rounded", radius: r(dw * (tablet ? 0.04 : 0.11)), fit: "cover", align: { x: 0.5, y: 0 } });
  if (o.headline) els.push({ type: "text", name: "Titulo", text: o.headline, font: o.font.title, color: o.text, size: r(92 * u), minSize: r(40 * u), box: [m, r(H * 0.05), W - 2 * m, r(H * (o.subline ? 0.11 : 0.15))], align: "center", valign: "middle", leading: 1.05 });
  if (o.subline) els.push({ type: "text", name: "Subtitulo", text: o.subline, font: o.font.body, color: o.text2, size: r(48 * u), minSize: r(24 * u), box: [m, r(H * 0.165), W - 2 * m, r(H * 0.05)], align: "center", valign: "top" });
  return { name: `tela_${String(o.index).padStart(2, "0")}_${o.platform}`, width: W, height: H, resolution: 72, elements: els };
}

// ------------------------------------------------------------------------------------------------ ID photo

/** Print sizes in mm; head = crown to chin. 3x4 is the Brazilian document photo, 35x45 the ICAO passport/visa size. */
export const ID_PRESETS: Record<string, { widthMm: number; heightMm: number; headMm: number; topMm: number; label: string }> = {
  "3x4": { widthMm: 30, heightMm: 40, headMm: 24, topMm: 3.5, label: "3x4 (documentos no Brasil)" },
  "5x7": { widthMm: 50, heightMm: 70, headMm: 34, topMm: 6, label: "5x7" },
  "35x45": { widthMm: 35, heightMm: 45, headMm: 34, topMm: 4, label: "35x45 mm (passaporte/visto, padrão ICAO; cabeça 32–36 mm)" },
  "2x2in": { widthMm: 51, heightMm: 51, headMm: 30, topMm: 7, label: "2x2 pol (EUA; cabeça 25–35 mm)" }
};

export const mmToPx = (mm: number, dpi: number) => Math.round((mm / 25.4) * dpi);

/**
 * Crown and chin from the width of the cut-out person row by row ([y, left, right]): the head is the first bulge,
 * the neck the narrowest run after it, and the chin is where the width falls close to the neck's.
 */
export function estimateHead(rows: Array<[number, number, number]>): { crown: number; chin: number; centerX: number; headWidth: number; neckWidth: number | null; estimated: boolean } {
  const pts = rows.filter((r) => r[2] > r[1]);
  if (!pts.length) throw new Error("No person found in the measured rows.");
  const w = pts.map((r) => r[2] - r[1]);
  const crown = pts[0][0];
  const step = pts.length > 1 ? pts[1][0] - pts[0][0] : 1;
  let headMax = 0, iMax = 0;
  let i = 0;
  // head: grow until the width falls clearly below its maximum
  for (; i < w.length; i++) {
    if (w[i] >= headMax) {
      headMax = w[i];
      iMax = i;
    } else if (w[i] < headMax * 0.85) break;
  }
  let neckW = Infinity, iNeck = -1;
  for (let j = i; j < w.length; j++) {
    if (w[j] < neckW) {
      neckW = w[j];
      iNeck = j;
    }
    if (iNeck >= 0 && w[j] > neckW * 1.2 && w[j] > headMax * 0.9) break;
  }
  const centerX = (pts[iMax][1] + pts[iMax][2]) / 2;
  if (iNeck < 0 || !Number.isFinite(neckW)) {
    return { crown, chin: Math.round(crown + headMax * 1.4), centerX, headWidth: headMax, neckWidth: null, estimated: true };
  }
  const limit = neckW + 0.2 * (headMax - neckW);
  let iChin = iNeck;
  for (let j = iMax; j <= iNeck; j++) {
    if (w[j] <= limit) {
      iChin = j;
      break;
    }
  }
  const chin = Math.round(pts[iChin][0] - step / 2);
  return { crown, chin, centerX, headWidth: headMax, neckWidth: neckW, estimated: false };
}

/** Crop rectangle in source px and output size for a preset. */
export function idPhotoGeometry(head: { crown: number; chin: number; centerX: number }, preset: { widthMm: number; heightMm: number; headMm: number; topMm: number }, dpi: number) {
  const W = mmToPx(preset.widthMm, dpi), H = mmToPx(preset.heightMm, dpi);
  const headPx = mmToPx(preset.headMm, dpi), topPx = mmToPx(preset.topMm, dpi);
  const k = headPx / Math.max(1, head.chin - head.crown);
  const left = head.centerX - W / 2 / k;
  const top = head.crown - topPx / k;
  return { width: W, height: H, scale: k, crop: [Math.round(left), Math.round(top), Math.round(left + W / k), Math.round(top + H / k)] as [number, number, number, number] };
}

/** Copies of the photo on a 10x15 cm (4x6 in) sheet with 2 mm gaps, centred. */
export function sheetPositions(photoW: number, photoH: number, dpi: number, sheet: "10x15" | "13x18" = "10x15") {
  const [sw, sh] = sheet === "13x18" ? [mmToPx(127, dpi), mmToPx(178, dpi)] : [mmToPx(102, dpi), mmToPx(152, dpi)];
  const gap = mmToPx(2, dpi), margin = mmToPx(4, dpi);
  const cols = Math.max(1, Math.floor((sw - 2 * margin + gap) / (photoW + gap)));
  const rowsN = Math.max(1, Math.floor((sh - 2 * margin + gap) / (photoH + gap)));
  const gridW = cols * photoW + (cols - 1) * gap, gridH = rowsN * photoH + (rowsN - 1) * gap;
  const x0 = Math.round((sw - gridW) / 2), y0 = Math.round((sh - gridH) / 2);
  const positions: Array<[number, number]> = [];
  for (let rr = 0; rr < rowsN; rr++) for (let cc = 0; cc < cols; cc++) positions.push([x0 + cc * (photoW + gap), y0 + rr * (photoH + gap)]);
  return { width: sw, height: sh, positions };
}

// ------------------------------------------------------------------------------------------------ folder batches

const IMAGE_EXT = /\.(jpe?g|png|tiff?|psd|webp|heic)$/i;

/** Jobs for a folder batch: never writes into the input folder, never over an existing file unless overwrite. */
export function folderJobs(o: { inputFolder?: string; files?: string[]; outputFolder: string; format: "same" | "jpg" | "png"; suffix?: string; overwrite?: boolean; maxFiles?: number }) {
  const inputs = (o.files && o.files.length ? o.files : o.inputFolder ? fs.readdirSync(o.inputFolder).filter((f) => IMAGE_EXT.test(f)).sort().map((f) => path.join(o.inputFolder as string, f)) : []).slice(0, o.maxFiles ?? 500);
  if (!inputs.length) throw new Error("No images found (jpg, png, tif, psd, webp).");
  const out = path.resolve(o.outputFolder);
  const jobs: Array<{ input: string; output: string; format: "jpg" | "png" }> = [];
  const skipped: Array<{ input: string; reason: string }> = [];
  for (const input of inputs) {
    if (path.resolve(path.dirname(input)).toLowerCase() === out.toLowerCase())
      throw Object.assign(new Error("outputFolder is the folder of the originals: pick another folder so the originals are never touched."), { code: "INVALID_PARAMS" });
    const ext = path.extname(input).toLowerCase();
    const fmt: "jpg" | "png" = o.format === "png" || (o.format === "same" && ext === ".png") ? "png" : "jpg";
    const output = path.join(out, `${path.basename(input, path.extname(input))}${o.suffix ?? ""}.${fmt}`);
    if (!o.overwrite && fs.existsSync(output)) {
      skipped.push({ input, reason: `already exists: ${output}` });
      continue;
    }
    jobs.push({ input, output, format: fmt });
  }
  return { jobs, skipped };
}

function chunks<T>(a: T[], n: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < a.length; i += n) out.push(a.slice(i, i + n));
  return out;
}

// ------------------------------------------------------------------------------------------------ tools

async function buildPages(router: BridgeRouter, pages: Page[], label: string) {
  const res = await router.dispatch("photoshop", "ps.layout.build", { pages }, { timeoutMs: 120000 + pages.length * 90000, undoGroup: `MCP: ${label}` });
  return ((res.data || {}) as { pages: Array<Record<string, unknown>> }).pages;
}

async function withPreview(router: BridgeRouter, data: Record<string, unknown>) {
  const pv = await recipePreview(router, data);
  return buildImageToolResponse(pv.previewNote ? { ...data, previewNote: pv.previewNote } : data, { filePath: pv.filePath, base64Data: pv.base64Data, mimeType: pv.mimeType, includeImageContent: true });
}

async function fontsFor(router: BridgeRouter, fonts: Record<string, string | undefined>) {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(fonts)) if (v) out[k] = (await resolvePsFont(router, v)) as string;
  return out;
}

const Out = {
  outputPath: z.string().optional().describe("Image file to write (extension optional). PNG by default."),
  format: z.enum(["png", "jpg", "webp"]).optional().default("png"),
  quality: z.number().int().min(1).max(100).optional(),
  psdPath: z.string().optional().describe("Also save the layered result as a PSD copy.")
};
/** Output fields for recipes whose `format` is the canvas format. */
const OutE = {
  outputPath: Out.outputPath,
  exportFormat: z.enum(["png", "jpg", "webp"]).optional().default("png"),
  quality: Out.quality,
  psdPath: Out.psdPath
};

export function registerPhotoshopFase2Recipes(server: McpServer, router: BridgeRouter): void {
  server.tool(
    "ps_recipe_sticker",
    "Recipe: die-cut sticker from a photo or PNG. Cuts the subject out (skipped when the file already has transparency), adds a " +
      "smooth white border that follows the outline with rounded corners (expanded and smoothed selection on its own layer, not a " +
      "bumpy stroke), a soft shadow and an optional tilt. Transparent PNG by default. Layers: Adesivo (Smart Object), Borda.",
    {
      filePath: z.string().optional().describe("Image to open (closed again unchanged). Default: documentName or the active document."),
      documentName: z.string().optional(),
      cutout: z.enum(["auto", "yes", "no"]).optional(),
      method: z.enum(["removeBackground", "selectSubject"]).optional(),
      border: z.number().min(1).max(500).optional().describe("Border width in px (default 3.5 % of the subject's long side)."),
      borderColor: z.string().optional().describe("'#RRGGBB' (default white)."),
      roundness: z.number().min(0.1).max(3).optional().describe("Corner smoothing as a multiple of the border (default 0.8)."),
      shadow: z.boolean().optional().describe("Soft drop shadow under the border (default true)."),
      shadowOpacity: z.number().min(0).max(100).optional(),
      rotate: z.number().min(-45).max(45).optional().describe("Tilt in degrees (e.g. -6) for a stuck-on look."),
      documentTitle: z.string().optional(),
      closeAfter: z.boolean().optional().describe("With outputPath: close the sticker document after writing the file."),
      maxSide: z.number().int().min(0).optional().describe("Longest side of the photo before cutting, px (default 2000: a camera photo would make a huge sticker; 0 keeps the size)."),
      ...Out
    },
    async (params) => {
      try {
        if (params.borderColor && !HEX.test(params.borderColor)) throw new Error("borderColor must be '#RRGGBB'.");
        const res = await router.dispatch("photoshop", "ps.recipe.sticker", { ...params, borderColor: params.borderColor ? norm(params.borderColor) : undefined }, { timeoutMs: 240000, undoGroup: "MCP: Sticker" });
        return withPreview(router, res.data as Record<string, unknown>);
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );

  server.tool(
    "ps_recipe_poster",
    "Recipe: a finished poster in one of 8 styles, as an editable document: boldType (giant type, one word per line), popColor " +
      "(bright flat colours, circles, cut-out subject, CTA pill), retroPrint (cream paper, frame, photo in a circle, grain), surreal3D " +
      "(pastel gradient, shaded spheres, floating subject), splash (dark, colour burst or your splash PNG, heavy tilted title), " +
      "darkPremium (black, gold halo, reflection, serif), editorial (big photo, serif headline, rule, details) and monoMagazine " +
      "(full-bleed black-and-white photo, masthead, cover lines). Text is fitted into its box (wrapped and shrunk, warns when it " +
      "cannot fit). Colours and fonts come from the style, or from a brand kit / style family (kitPath). Pass a photo for the image " +
      "(cut out automatically where the style needs it). Returns the layers, warnings (missing font, text overflow) and a preview.",
    {
      style: z.enum(POSTER_STYLES),
      title: z.string().min(1),
      subtitle: z.string().optional(),
      details: z.array(z.string()).optional().describe("Lines such as date, place, price."),
      cta: z.string().optional(),
      imagePath: z.string().optional(),
      cutout: z.boolean().optional().describe("false: place the photo whole, no cut-out. Use for landscapes and photos without a clear subject (Photoshop stops on a blocking alert otherwise)."),
      splashPath: z.string().optional().describe("splash style: a splash/explosion PNG with transparency to put behind the subject (else coloured drops)."),
      format: z.string().optional().describe(`Canvas: ${Object.keys(PAGE_FORMATS).join(", ")} (default feed4x5). a3/a4/a5 at 300 ppi.`),
      width: z.number().int().positive().optional(),
      height: z.number().int().positive().optional(),
      kitPath: z.string().optional().describe("kit-de-marca.json or 'estilo:<id>' (skills/_shared/estilos.json): overrides the style's colours and fonts."),
      colors: z.object({ bg: z.string().optional(), text: z.string().optional(), accent: z.string().optional(), accent2: z.string().optional() }).optional(),
      fonts: z.object({ title: z.string().optional(), body: z.string().optional(), label: z.string().optional() }).optional().describe("PostScript or display names (e.g. 'Montserrat ExtraBold')."),
      documentTitle: z.string().optional(),
      ...OutE
    },
    async (params) => {
      try {
        const size = pageSize(params.format, params.width, params.height);
        const palette: Partial<Palette> = {};
        if (params.kitPath) {
          const kit = resolveKit({ kitPath: params.kitPath });
          Object.assign(palette, { bg: kit.colors.fundo, surface: kit.colors.superficie, text: kit.colors.texto, text2: kit.colors.textoSecundario, accent: kit.colors.destaque, title: kit.fonts.titulo, body: kit.fonts.corpo, label: kit.fonts.rotulo });
        }
        for (const [k, v] of Object.entries(params.colors ?? {})) {
          if (!v) continue;
          if (!HEX.test(v)) throw new Error(`colors.${k} must be '#RRGGBB'.`);
          (palette as Record<string, string>)[k] = norm(v);
        }
        Object.assign(palette, await fontsFor(router, params.fonts ?? {}));
        const page = posterPlan({ style: params.style, title: params.title, subtitle: params.subtitle, details: params.details, cta: params.cta, imagePath: params.imagePath, cutout: params.cutout, splashPath: params.splashPath, ...size, palette, name: params.documentTitle });
        const pages = await buildPages(router, [{ ...page, outputPath: params.outputPath, psdPath: params.psdPath, format: params.exportFormat, quality: params.quality }], "Poster");
        return withPreview(router, { style: params.style, size: [size.width, size.height], ...pages[0] });
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );

  server.tool(
    "ps_recipe_product_scene",
    "Recipe: product photo → product in a scene, editable: flatLay (top view on a solid surface, soft even shadow, light grain), " +
      "floatingSplash (product floating and tilted, colour glow, drops or your splash PNG, shadow far below), windowShadow (warm " +
      "wall, window-blind light falling over product and background) and premiumHalo (dark gradient, coloured halo, reflection). " +
      "Builds on ps_recipe_product_shot (cut-out, Smart Object, safe area) and adds the scene layers. Real liquid splashes need a " +
      "splash PNG (stock) — generative fill spends credits and is not used here.",
    {
      filePath: z.string().optional(),
      documentName: z.string().optional(),
      scene: z.enum(PRODUCT_SCENES),
      format: z.enum(Object.keys(FORMATS) as [string, ...string[]]).optional().describe("Default square1x1."),
      width: z.number().int().positive().optional(),
      height: z.number().int().positive().optional(),
      background: z.string().optional().describe("'#RRGGBB' (default per scene)."),
      accent: z.string().optional().describe("'#RRGGBB' glow / drops / halo colour (default the kit's accent, else per scene)."),
      kitPath: z.string().optional(),
      splashPath: z.string().optional(),
      cutout: z.enum(["auto", "yes", "no"]).optional(),
      documentTitle: z.string().optional(),
      ...OutE
    },
    async (params) => {
      try {
        for (const k of ["background", "accent"] as const) if (params[k] && !HEX.test(params[k] as string)) throw new Error(`${k} must be '#RRGGBB'.`);
        const f = FORMATS[params.format ?? "square1x1"];
        const W = params.width && params.height ? params.width : f.width, H = params.width && params.height ? params.height : f.height;
        const m = Math.round(Math.min(W, H) * 0.06);
        const kit = params.kitPath ? resolveKit({ kitPath: params.kitPath }) : null;
        const shot = sceneShot(params.scene, params.background ? norm(params.background) : undefined);
        const accent = params.accent ? norm(params.accent) : kit?.colors.destaque ?? (params.scene === "premiumHalo" ? "#C9A45C" : "#3A86FF");
        const bgCenter = shot.backgroundStyle === "gradient" ? (params.scene === "premiumHalo" ? "#2A2A30" : "#FFFFFF") : shot.background;
        const res = await router.dispatch(
          "photoshop",
          "ps.recipe.productShot",
          { filePath: params.filePath, documentName: params.documentName, width: W, height: H, safe: { top: m, right: m, bottom: m, left: m }, background: shot.background, backgroundCenter: bgCenter, backgroundStyle: shot.backgroundStyle, cutout: params.cutout, fill: shot.fill, anchor: shot.anchor, shadow: shot.shadow, documentTitle: params.documentTitle },
          { timeoutMs: 300000, undoGroup: "MCP: Product scene" }
        );
        const d = res.data as { document: string; product: { x: number; y: number; width: number; height: number }; warnings?: string[] };
        const pages = await buildPages(router, [{ documentName: d.document, elements: sceneExtras(params.scene, W, H, d.product, accent, params.splashPath), outputPath: params.outputPath, psdPath: params.psdPath, format: params.exportFormat, quality: params.quality }], "Product scene");
        return withPreview(router, { scene: params.scene, product: d.product, shotWarnings: d.warnings, ...pages[0] });
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );

  server.tool(
    "ps_recipe_marketplace_cards",
    "Recipe: one product photo → the main image for each marketplace by its rules (Mercado Livre 1200 px, Shopee 1024 px, Amazon " +
      "2000 px; pure white background, product centred and sized to the required share of the frame, no text or logo) and checks " +
      "each file (size, product share). Optional secondary info card with headline and benefits (allowed from the 2nd image on). " +
      "Writes JPGs to outputFolder; the source is not changed. Rules checked 18/12/2026 — they change: re-check the help pages.",
    {
      filePath: z.string().optional(),
      documentName: z.string().optional(),
      marketplaces: z.array(z.enum(["mercadolivre", "shopee", "amazon"])).min(1).optional().default(["mercadolivre", "shopee", "amazon"]),
      outputFolder: z.string(),
      baseName: z.string().optional().describe("File name prefix (default the source name). Amazon prefers the product id (ASIN/EAN) as the name."),
      cutout: z.enum(["auto", "yes", "no"]).optional(),
      benefits: z.array(z.string()).max(6).optional().describe("Info card: up to 6 short benefits."),
      headline: z.string().optional(),
      kitPath: z.string().optional(),
      keepOpen: z.boolean().optional().describe("Leave the documents open (default: closed after writing)."),
      quality: z.number().int().min(1).max(100).optional().default(90)
    },
    async (params) => {
      try {
        const base = params.baseName ?? (params.filePath ? path.basename(params.filePath, path.extname(params.filePath)) : params.documentName?.replace(/\.[^.]+$/, "") ?? "produto");
        const results: Array<Record<string, unknown>> = [];
        let firstFile: string | undefined;
        for (const mk of params.marketplaces) {
          const spec = MARKETPLACES[mk];
          const outputPath = path.join(params.outputFolder, `${base}_${mk}.jpg`);
          const res = await router.dispatch(
            "photoshop",
            "ps.recipe.productShot",
            { filePath: params.filePath, documentName: params.documentName, width: spec.size, height: spec.size, safe: { top: 0, right: 0, bottom: 0, left: 0 }, background: "#FFFFFF", backgroundCenter: "#FFFFFF", backgroundStyle: "solid", cutout: params.cutout, fill: spec.fill, anchor: "center", shadow: "none", documentTitle: `${base}_${mk}`, outputPath, format: "jpg", quality: params.quality },
            { timeoutMs: 300000, undoGroup: "MCP: Marketplace" }
          );
          const d = res.data as { document: string; product: { width: number; height: number }; file?: { path?: string } | string; warnings?: string[] };
          const check = checkMarketplace(mk, spec.size, d.product);
          const file = typeof d.file === "string" ? d.file : d.file?.path;
          firstFile ??= file;
          results.push({ marketplace: spec.label, file, size: spec.size, productShare: check.fill, ok: check.ok, issues: check.issues, rules: spec.rules, warnings: d.warnings });
          if (!params.keepOpen) await router.dispatch("photoshop", "ps.doc.close", { documentName: d.document, discardChanges: true });
        }
        let info: Record<string, unknown> | undefined;
        if (params.benefits?.length && firstFile) {
          const kit = resolveKit(params.kitPath ? { kitPath: params.kitPath } : {});
          const page = infoCardPlan({ size: 1200, imagePath: firstFile, headline: params.headline, benefits: params.benefits, accent: kit.colors.destaque, text: kit.colors.texto, font: { title: kit.fonts.titulo, body: kit.fonts.corpo } });
          const pages = await buildPages(router, [{ ...page, name: `${base}_info`, outputPath: path.join(params.outputFolder, `${base}_info.jpg`), format: "jpg", quality: params.quality, close: !params.keepOpen }], "Marketplace info");
          info = pages[0];
        }
        const data = { files: results, info, allOk: results.every((r) => r.ok), document: null, file: info?.file ?? firstFile };
        return withPreview(router, data);
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );

  server.tool(
    "ps_recipe_before_after",
    "Recipe: before/after image from two photos: sideBySide (halves), split (same framing, the after photo shown on the right of a " +
      "divider with a handle — for retouch, colour grading, cleaning) or stacked (top/bottom, for stories). Both photos are Smart " +
      "Objects clipped to frames (move or rescale them to line up), with optional ANTES/DEPOIS pills.",
    {
      beforePath: z.string(),
      afterPath: z.string(),
      layout: z.enum(["sideBySide", "split", "stacked"]).optional().default("split"),
      format: z.string().optional().describe("Default square1x1 (story9x16 suits stacked)."),
      width: z.number().int().positive().optional(),
      height: z.number().int().positive().optional(),
      labels: z.array(z.string()).length(2).optional().default(["Antes", "Depois"]),
      showLabels: z.boolean().optional().default(true),
      labelColor: z.string().optional().default("#111111"),
      labelText: z.string().optional().default("#FFFFFF"),
      divider: z.string().optional().default("#FFFFFF"),
      font: z.string().optional().default("Arial-BoldMT"),
      documentTitle: z.string().optional(),
      ...OutE
    },
    async (params) => {
      try {
        const size = pageSize(params.format ?? "square1x1", params.width, params.height);
        const font = (await resolvePsFont(router, params.font)) as string;
        const page = beforeAfterPlan({ before: params.beforePath, after: params.afterPath, layout: params.layout, width: size.width, height: size.height, labels: [params.labels[0], params.labels[1]], labelColor: norm(params.labelColor), labelText: norm(params.labelText), divider: norm(params.divider), font, showLabels: params.showLabels });
        const pages = await buildPages(router, [{ ...page, name: params.documentTitle ?? page.name, outputPath: params.outputPath, psdPath: params.psdPath, format: params.exportFormat, quality: params.quality }], "Before after");
        return withPreview(router, pages[0]);
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );

  server.tool(
    "ps_recipe_batch_watermark",
    "Recipe: watermark every image of a folder (or a file list) with a logo file or a text — corner, centre or tiled diagonally — and " +
      "write copies to ANOTHER folder (refused when it is the originals' folder; existing outputs are skipped unless overwrite). The " +
      "originals are opened and closed without saving. Runs in chunks of 8 files.",
    {
      inputFolder: z.string().optional(),
      files: z.array(z.string()).optional(),
      outputFolder: z.string(),
      logoPath: z.string().optional().describe("PNG/SVG/AI logo (the light version, for dark or busy photos)."),
      logoPathDark: z.string().optional().describe("Dark version of the logo: used on photos whose corner is light (measured per photo)."),
      text: z.string().optional().describe("Text watermark (when there is no logo), e.g. '© Studio 2026'."),
      font: z.string().optional(),
      color: z.string().optional().default("auto").describe("'#RRGGBB', or 'auto' (default): white on dark corners, near-black on light ones, per photo."),
      position: z.enum(["top-left", "top-right", "bottom-left", "bottom-right", "center", "tile"]).optional().default("bottom-right"),
      size: z.number().min(0.01).max(0.9).optional().describe("Logo width as a share of the image width (default 0.18); text height as a share of the short side (default 0.045)."),
      opacity: z.number().min(5).max(100).optional().default(60),
      margin: z.number().min(0).max(0.3).optional().describe("Share of the short side (default 0.04)."),
      angle: z.number().optional().describe("tile: rotation (default -30)."),
      format: z.enum(["same", "jpg", "png"]).optional().default("same"),
      quality: z.number().int().min(1).max(100).optional().default(90),
      suffix: z.string().optional().default(""),
      overwrite: z.boolean().optional().default(false),
      maxFiles: z.number().int().positive().optional().default(500),
      maxSide: z.number().int().positive().optional().describe("Also shrink the copies to this longest side, px (e.g. 2048 for the web; default keeps the size).")
    },
    async (params) => {
      try {
        if (!params.logoPath && !params.text) throw new Error("Give logoPath or text.");
        if (params.color && params.color !== "auto" && !HEX.test(params.color)) throw new Error("color must be '#RRGGBB' or 'auto'.");
        const { jobs, skipped } = folderJobs(params);
        const font = params.font ? await resolvePsFont(router, params.font) : undefined;
        const watermark = { logoPath: params.logoPath, logoPathDark: params.logoPathDark, text: params.text, font, color: params.color === "auto" ? "auto" : norm(params.color), position: params.position, size: params.size, opacity: params.opacity, margin: params.margin, angle: params.angle };
        const written: unknown[] = [], failed: unknown[] = [];
        for (const part of chunks(jobs, 8)) {
          const res = await router.dispatch("photoshop", "ps.recipe.batchWatermark", { files: part, watermark, quality: params.quality, maxSide: params.maxSide }, { timeoutMs: 60000 + part.length * 45000 });
          const d = res.data as { written: unknown[]; failed: unknown[] };
          written.push(...d.written);
          failed.push(...d.failed);
        }
        return formatSuccessResponse({ outputFolder: params.outputFolder, written: written.length, failed, skipped, files: written.slice(0, 20), originalsTouched: false });
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );

  server.tool(
    "ps_recipe_batch_mockup",
    "Recipe: one mockup PSD → one image per design. Replaces the contents of the mockup's Smart Object (by name, else the first one) " +
      "with each file of a folder and exports a JPG/PNG per design to outputFolder. The mockup is opened and closed without saving " +
      "(or, when it is an open document, put back to its state). Designs should have the Smart Object's proportions.",
    {
      mockupPath: z.string().optional().describe("Mockup PSD/PSB. Or documentName of an open mockup."),
      documentName: z.string().optional(),
      layerName: z.string().optional().describe("Smart Object that receives the design."),
      inputFolder: z.string().optional(),
      files: z.array(z.string()).optional(),
      outputFolder: z.string(),
      format: z.enum(["jpg", "png"]).optional().default("jpg"),
      quality: z.number().int().min(1).max(100).optional().default(90),
      suffix: z.string().optional().default("_mockup"),
      overwrite: z.boolean().optional().default(false),
      maxFiles: z.number().int().positive().optional().default(300)
    },
    async (params) => {
      try {
        if (!params.mockupPath && !params.documentName) throw new Error("Give mockupPath or documentName.");
        const { jobs, skipped } = folderJobs({ ...params, format: params.format });
        const written: unknown[] = [], failed: unknown[] = [];
        let so: unknown;
        for (const part of chunks(jobs, 8)) {
          const res = await router.dispatch("photoshop", "ps.recipe.batchMockup", { mockupPath: params.mockupPath, documentName: params.documentName, layerName: params.layerName, files: part, quality: params.quality }, { timeoutMs: 60000 + part.length * 40000 });
          const d = res.data as { written: unknown[]; failed: unknown[]; smartObject: unknown };
          so = d.smartObject;
          written.push(...d.written);
          failed.push(...d.failed);
        }
        return formatSuccessResponse({ smartObject: so, outputFolder: params.outputFolder, written: written.length, failed, skipped, files: written.slice(0, 20), mockupChanged: false });
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );

  server.tool(
    "ps_recipe_id_photo",
    "Recipe: ID photo from a portrait: cuts the person out, finds the top of the head and the chin from the outline (the neck is the " +
      "narrowest run below the head), scales so the head has the preset's height, centres it, puts a plain background and writes a " +
      "300 ppi JPG, plus a print sheet (10x15 cm) with as many copies as fit and light cut lines. Presets: 3x4 (Brazilian documents), " +
      "35x45 (ICAO passport/visa), 5x7, 2x2in (USA). Two calls: the first only measures and returns a picture of the head with the " +
      "estimated top (red) and chin (blue) lines and grey ticks labelled in source px; look at it (the outline cannot see a chin " +
      "behind a beard or a neck as wide as the jaw), then call again with chinY/crownY read from the ticks, or confirmHead: true " +
      "if the lines are right. Official rules (expression, glasses, lighting) are the person's to check; Brazilian passports are " +
      "photographed at the PF.",
    {
      filePath: z.string().optional(),
      documentName: z.string().optional(),
      preset: z.enum(Object.keys(ID_PRESETS) as [string, ...string[]]).optional().default("3x4"),
      custom: z.object({ widthMm: z.number().positive(), heightMm: z.number().positive(), headMm: z.number().positive(), topMm: z.number().min(0) }).optional(),
      dpi: z.number().int().min(150).max(1200).optional().default(300),
      background: z.string().optional().default("#FFFFFF"),
      crownY: z.number().optional().describe("Top of the head in the source photo, px (overrides the estimate)."),
      chinY: z.number().optional().describe("Chin in the source photo, px."),
      outputPath: z.string().optional(),
      sheet: z.enum(["none", "10x15", "13x18"]).optional().default("10x15"),
      sheetPath: z.string().optional().describe("Default: outputPath with '_folha'."),
      method: z.enum(["removeBackground", "selectSubject"]).optional(),
      confirmHead: z.boolean().optional().describe("true: build with the estimated lines without the check picture (batch, or after you checked them).")
    },
    async (params) => {
      try {
        if (!HEX.test(params.background)) throw new Error("background must be '#RRGGBB'.");
        const preset = params.custom ?? ID_PRESETS[params.preset];
        const m = await router.dispatch("photoshop", "ps.recipe.idPhoto", { stage: "measure", filePath: params.filePath, documentName: params.documentName, method: params.method }, { timeoutMs: 240000 });
        const md = m.data as { document: string; rows: Array<[number, number, number]>; subject: number[] };
        const head = estimateHead(md.rows);
        if (typeof params.crownY === "number") head.crown = params.crownY;
        if (typeof params.chinY === "number") head.chin = params.chinY;
        if (!params.confirmHead && params.chinY === undefined) {
          const checkPath = path.join(os.tmpdir(), `mcp_id_check_${Date.now()}.jpg`);
          try {
            const c = await router.dispatch("photoshop", "ps.recipe.idPhoto", { stage: "check", documentName: md.document, crown: head.crown, chin: head.chin, centerX: head.centerX, checkPath }, { timeoutMs: 120000 });
            const cd = c.data as { file: string; tick: number };
            return buildImageToolResponse(
              {
                step: "check",
                head: { crownY: head.crown, chinY: head.chin, centerX: Math.round(head.centerX), estimatedFromOutline: true },
                next:
                  "Look at the picture: red = top of the head (hair included), blue = chin (bottom of the jaw, under a beard). Grey ticks every " +
                  `${cd.tick} px are labelled with their y in the source photo. Call again with the same file and chinY (and crownY if the ` +
                  "red line is off) read from the ticks, or confirmHead: true if both lines are right."
              },
              { filePath: cd.file, includeImageContent: true }
            );
          } finally {
            await router.dispatch("photoshop", "ps.doc.close", { documentName: md.document, discardChanges: true }).catch(() => undefined);
          }
        }
        const g = idPhotoGeometry(head, preset, params.dpi);
        const warnings: string[] = [];
        if (head.estimated && params.chinY === undefined) warnings.push("CHIN_ESTIMATED: no neck found in the outline; the head height is a guess (1.4 × its width). Check the preview and pass chinY.");
        if (g.scale > 1.05) warnings.push(`LOW_RESOLUTION: the photo is enlarged ${Math.round(g.scale * 100)} %: use a sharper, closer photo.`);
        const sheetSpec = params.sheet !== "none" ? sheetPositions(g.width, g.height, params.dpi, params.sheet as "10x15" | "13x18") : null;
        const outputPath = params.outputPath;
        const sheetPath = params.sheetPath ?? (outputPath ? outputPath.replace(/(\.jpe?g)?$/i, "_folha.jpg") : undefined);
        const b = await router.dispatch(
          "photoshop",
          "ps.recipe.idPhoto",
          { stage: "build", documentName: md.document, crop: g.crop, width: g.width, height: g.height, dpi: params.dpi, background: norm(params.background), outputPath, sheet: sheetSpec ? { ...sheetSpec, guides: true } : undefined, sheetPath: sheetSpec ? sheetPath : undefined },
          { timeoutMs: 240000, undoGroup: "MCP: ID photo" }
        );
        const data = { ...(b.data as Record<string, unknown>), preset: params.custom ? "custom" : params.preset, head: { crown: head.crown, chin: head.chin, centerX: Math.round(head.centerX), estimated: head.estimated }, scale: Math.round(g.scale * 1000) / 1000, copiesOnSheet: sheetSpec?.positions.length ?? 0, warnings };
        return withPreview(router, data);
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );

  server.tool(
    "ps_image_stack",
    "Image stack from several shots of the same scene (tripod or hand-held; aligned automatically): median removes people and cars " +
      "that move between shots (5+ shots work best) and cleans noise, mean smooths noise and water, focus blends a focus series " +
      "(Auto-Blend, seamless tones) and exposure blends brackets (darkest shot only in the highlights, brightest only in the shadows, " +
      "editable masks). Opens the files, builds a new document; the files are not changed.",
    {
      files: z.array(z.string()).min(2).optional(),
      inputFolder: z.string().optional(),
      mode: z.enum(["median", "mean", "focus", "exposure", "layers"]).optional().default("median"),
      align: z.boolean().optional().default(true),
      cropEdges: z.boolean().optional().default(true).describe("After auto-align, crop to the area every shot covers (no transparent or ghosted edges)."),
      documentTitle: z.string().optional(),
      ...Out
    },
    async (params) => {
      try {
        const files = params.files?.length ? params.files : params.inputFolder ? fs.readdirSync(params.inputFolder).filter((f) => IMAGE_EXT.test(f)).sort().map((f) => path.join(params.inputFolder as string, f)) : [];
        if (files.length < 2) throw new Error("Give at least 2 files (files or inputFolder).");
        const res = await router.dispatch("photoshop", "ps.imageStack", { ...params, files }, { timeoutMs: 120000 + files.length * 60000, undoGroup: "MCP: Image stack" });
        return withPreview(router, res.data as Record<string, unknown>);
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );

  server.tool(
    "ps_recipe_app_screens",
    "Recipe: App Store / Google Play screenshots: one page per app screenshot with a headline (and subline) on a brand background " +
      "and the screenshot in a drawn phone (or tablet) frame with rounded screen and shadow. Sizes: ios69 1320x2868, ios65 " +
      "1284x2778, ipad13 2064x2752, android 1080x1920. Writes numbered files to outputFolder without transparency (the stores refuse alpha).",
    {
      screenshots: z.array(z.string()).min(1).max(10),
      headlines: z.array(z.string()).optional().describe("One per screenshot (short benefit, 2–5 words)."),
      sublines: z.array(z.string()).optional(),
      platform: z.enum(["ios69", "ios65", "ipad13", "android"]).optional().default("ios69"),
      outputFolder: z.string().optional(),
      kitPath: z.string().optional(),
      background: z.string().optional(),
      background2: z.string().optional().describe("Second colour for a vertical gradient."),
      textColor: z.string().optional(),
      deviceColor: z.string().optional().default("#111111"),
      fonts: z.object({ title: z.string().optional(), body: z.string().optional() }).optional(),
      format: z.enum(["png", "jpg"]).optional().default("png"),
      keepOpen: z.boolean().optional().default(false)
    },
    async (params) => {
      try {
        const kit = resolveKit(params.kitPath ? { kitPath: params.kitPath } : {});
        for (const k of ["background", "background2", "textColor", "deviceColor"] as const) if (params[k] && !HEX.test(params[k] as string)) throw new Error(`${k} must be '#RRGGBB'.`);
        const f = await fontsFor(router, { title: params.fonts?.title ?? kit.fonts.titulo, body: params.fonts?.body ?? kit.fonts.corpo });
        const pages: Page[] = params.screenshots.map((s, i) => {
          const pg = appScreenPlan({ platform: params.platform, screenshot: s, headline: params.headlines?.[i], subline: params.sublines?.[i], bg: params.background ? norm(params.background) : kit.colors.fundo, bg2: params.background2 ? norm(params.background2) : undefined, text: params.textColor ? norm(params.textColor) : kit.colors.texto, text2: kit.colors.textoSecundario, device: norm(params.deviceColor), font: { title: f.title, body: f.body }, index: i + 1 });
          return { ...pg, outputPath: params.outputFolder ? path.join(params.outputFolder, `${pg.name}.${params.format}`) : undefined, format: params.format, transparent: false, close: !!params.outputFolder && !params.keepOpen };
        });
        const out = await buildPages(router, pages, "App screens");
        const last = out[out.length - 1] ?? {};
        return withPreview(router, { platform: params.platform, size: APP_SCREEN_SIZES[params.platform], pages: out, document: last.document, file: last.file });
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );
}
