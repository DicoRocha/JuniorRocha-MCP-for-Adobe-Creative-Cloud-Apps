/**
 * Illustrator, phase 3 (18/12/2026): brand delivery and prepress — design tokens, style guide, WCAG contrast,
 * placeholder text, logo stress test, crop marks / black overprint, symbols, links, editable SVG import, colour
 * ramps, isometric faces and simple charts.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { BridgeRouter } from "../../core/bridge-router.js";
import { buildImageToolResponse, formatErrorResponse, formatSuccessResponse } from "../../core/image-helper.js";
import { hexToRgb } from "../../core/brand-kit.js";

const HEX = /^#?[0-9a-f]{6}$/i;
const norm = (h: string) => (h.startsWith("#") ? h : `#${h}`).toUpperCase();

// ------------------------------------------------------------------------------------------------ colour maths

/** WCAG 2.x relative luminance. */
export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(norm(hex)).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return Math.round(((l1 + 0.05) / (l2 + 0.05)) * 100) / 100;
}

/** WCAG levels: large text is 18 pt+ (or 14 pt bold); non-text UI needs 3:1. */
export function wcag(ratio: number, large: boolean): { AA: boolean; AAA: boolean } {
  return large ? { AA: ratio >= 3, AAA: ratio >= 4.5 } : { AA: ratio >= 4.5, AAA: ratio >= 7 };
}

function rgbToHsl([r, g, b]: number[]): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

function hslToHex(h: number, s: number, l: number): string {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return `#${[f(0), f(8), f(4)].map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}

/**
 * Tonal ramp from a brand colour, 50–900 like design-system palettes: same hue, lightness from 96 % to 14 %,
 * saturation eased at the ends. The step closest to the brand colour is replaced by the colour itself.
 */
export function colorRamp(hex: string, steps = 10): Array<{ name: string; hex: string }> {
  const [h, s, l] = rgbToHsl(hexToRgb(norm(hex)));
  const names = steps === 10 ? ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900"] : Array.from({ length: steps }, (_, i) => String(i + 1));
  const out = names.map((name, i) => {
    const t = steps === 1 ? 0.5 : i / (steps - 1);
    const L = 0.96 - t * (0.96 - 0.14);
    const S = Math.min(1, s * (0.75 + 0.35 * Math.sin(Math.PI * t)));
    return { name, hex: hslToHex(h, S, L) };
  });
  let best = 0;
  out.forEach((o, i) => {
    if (Math.abs(rgbToHsl(hexToRgb(o.hex))[2] - l) < Math.abs(rgbToHsl(hexToRgb(out[best].hex))[2] - l)) best = i;
  });
  out[best] = { name: out[best].name, hex: norm(hex) };
  return out;
}

// ------------------------------------------------------------------------------------------------ tokens

export interface RawTokens {
  colors: Array<{ hex: string; role: string; uses: number; weight: number }>;
  fonts: Array<{ postScriptName: string; family: string; style: string; chars: number; sizes: number[] }>;
  fontSizes: Array<{ size: number; chars: number }>;
  swatches: Array<{ name: string; hex: string | null; cmyk: number[] | null; spot: boolean }>;
  artboards: Array<{ name: string; width: number; height: number }>;
}

function dist(a: string, b: string) {
  const [r1, g1, b1] = hexToRgb(a), [r2, g2, b2] = hexToRgb(b);
  return Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2);
}

/** Merges near-identical colours, ranks by use and assigns brand-kit roles. */
export function summarizeTokens(raw: RawTokens, maxColors = 12) {
  const merged: Array<{ hex: string; roles: Set<string>; weight: number; uses: number }> = [];
  for (const c of [...raw.colors].sort((a, b) => b.weight - a.weight)) {
    const hit = merged.find((m) => dist(m.hex, c.hex) < 8);
    if (hit) {
      hit.weight += c.weight;
      hit.uses += c.uses;
      hit.roles.add(c.role);
    } else merged.push({ hex: c.hex, roles: new Set([c.role]), weight: c.weight, uses: c.uses });
  }
  for (const s of raw.swatches) if (s.hex && !merged.some((m) => dist(m.hex, s.hex as string) < 8)) merged.push({ hex: s.hex, roles: new Set(["swatch"]), weight: 0, uses: 0 });
  const colors = merged.slice(0, maxColors).map((m) => ({ hex: m.hex, roles: [...m.roles], uses: m.uses, swatch: raw.swatches.find((s) => s.hex && dist(s.hex, m.hex) < 8)?.name ?? null }));
  const fills = colors.filter((c) => c.roles.includes("fill"));
  const texts = colors.filter((c) => c.roles.includes("text"));
  const sat = (h: string) => rgbToHsl(hexToRgb(h))[1];
  const fundo = fills[0]?.hex ?? "#FFFFFF";
  const texto = texts[0]?.hex ?? (luminance(fundo) > 0.4 ? "#111111" : "#FFFFFF");
  const destaque = [...colors].filter((c) => c.hex !== fundo && c.hex !== texto).sort((a, b) => sat(b.hex) - sat(a.hex))[0]?.hex ?? texto;
  const superficie = fills.find((c) => c.hex !== fundo && c.hex !== destaque)?.hex ?? fundo;
  const textoSecundario = texts.find((c) => c.hex !== texto)?.hex ?? texto;
  const fonts = [...raw.fonts].sort((a, b) => b.chars - a.chars);
  const corpo = fonts[0]?.postScriptName;
  const titulo = [...raw.fonts].sort((a, b) => Math.max(...b.sizes) - Math.max(...a.sizes))[0]?.postScriptName ?? corpo;
  const rotulo = fonts.find((f) => f.postScriptName !== corpo && f.postScriptName !== titulo)?.postScriptName ?? corpo;
  const scale = [...new Set(raw.fontSizes.filter((s) => s.chars > 0).map((s) => Math.round(s.size)))].sort((a, b) => a - b);
  return { colors, roles: { fundo, superficie, texto, textoSecundario, destaque }, fonts: fonts.map((f) => ({ postScriptName: f.postScriptName, family: f.family, style: f.style, sizes: f.sizes })), typeRoles: { titulo, corpo, rotulo }, typeScale: scale, artboards: raw.artboards };
}

export type TokenSummary = ReturnType<typeof summarizeTokens>;
const slug = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function tokensAs(t: TokenSummary, format: "json" | "css" | "tailwind" | "kit"): string {
  const named = t.colors.map((c, i) => ({ name: c.swatch ? slug(c.swatch) || `cor-${i + 1}` : `cor-${i + 1}`, hex: c.hex }));
  if (format === "css") {
    const lines = [":root {"];
    for (const [role, hex] of Object.entries(t.roles)) lines.push(`  --${slug(role)}: ${hex};`);
    for (const c of named) lines.push(`  --${c.name}: ${c.hex};`);
    for (const [role, ps] of Object.entries(t.typeRoles)) if (ps) lines.push(`  --fonte-${role}: "${ps}";`);
    t.typeScale.forEach((s, i) => lines.push(`  --texto-${i + 1}: ${s}px;`));
    lines.push("}");
    return lines.join("\n") + "\n";
  }
  if (format === "tailwind") {
    const cfg = {
      theme: {
        extend: {
          colors: Object.fromEntries([...Object.entries(t.roles).map(([k, v]) => [slug(k), v]), ...named.map((c) => [c.name, c.hex])]),
          fontFamily: Object.fromEntries(Object.entries(t.typeRoles).filter(([, v]) => v).map(([k, v]) => [k, [v as string]])),
          fontSize: Object.fromEntries(t.typeScale.map((s, i) => [`t${i + 1}`, `${s}px`]))
        }
      }
    };
    return `/** @type {import('tailwindcss').Config} */\nmodule.exports = ${JSON.stringify(cfg, null, 2)};\n`;
  }
  if (format === "kit") {
    const usos: Array<[keyof TokenSummary["roles"], string]> = [["fundo", "fundo"], ["superficie", "superficie"], ["texto", "texto"], ["textoSecundario", "texto-secundario"], ["destaque", "destaque"]];
    const kit = {
      nome: "Extraído do Illustrator",
      cores: usos.map(([k, uso]) => ({ nome: uso, hex: t.roles[k], uso })),
      tipos: Object.fromEntries(Object.entries(t.typeRoles).filter(([, v]) => v).map(([k, v]) => [k, { postscript: v }]))
    };
    return JSON.stringify(kit, null, 2) + "\n";
  }
  return JSON.stringify(t, null, 2) + "\n";
}

// ------------------------------------------------------------------------------------------------ text checks

export const PLACEHOLDER_PATTERNS = [
  "lorem ipsum",
  "dolor sit amet",
  "\\bX{3,}\\b",
  "\\b0{3,}\\b",
  "t[ií]tulo aqui",
  "texto aqui",
  "seu texto",
  "your text",
  "insira (o )?texto",
  "nome (do|da) (cliente|empresa)",
  "\\bTBD\\b",
  "\\bTODO\\b",
  "\\[.*?\\]",
  "\\?\\?\\?"
];

/** Words written more than one way (e-mail / email / E-mail, café / cafe): same letters without case, accents or hyphens. */
export function spellingVariants(words: Record<string, number>): Array<{ forms: string[]; counts: number[] }> {
  const groups = new Map<string, Map<string, number>>();
  for (const [w, n] of Object.entries(words)) {
    const key = w.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/-/g, "");
    if (key.length < 4) continue;
    const g = groups.get(key) ?? new Map<string, number>();
    g.set(w, (g.get(w) ?? 0) + n);
    groups.set(key, g);
  }
  const out: Array<{ forms: string[]; counts: number[] }> = [];
  for (const g of groups.values()) {
    const forms = [...g.keys()];
    // case-only differences at the start of a sentence are normal: keep groups where letters, accents or hyphens differ
    const distinct = new Set(forms.map((f) => f.toLowerCase()));
    if (distinct.size > 1) out.push({ forms, counts: forms.map((f) => g.get(f) as number) });
  }
  return out;
}

// ------------------------------------------------------------------------------------------------ isometric / chart

/** Illustrator matrix [a, b, c, d] (x' = a·x + c·y, y' = b·x + d·y, y up) mapping flat art onto an isometric face. */
export function isoMatrix(face: "top" | "left" | "right"): [number, number, number, number] {
  const c = Math.cos(Math.PI / 6), s = Math.sin(Math.PI / 6);
  const r = (v: number) => Math.round(v * 1e6) / 1e6;
  if (face === "top") return [r(c), r(s), r(-c), r(s)];
  if (face === "left") return [r(c), r(-s), 0, 1];
  return [r(c), r(s), 0, 1];
}

export function niceMax(v: number): number {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

// ------------------------------------------------------------------------------------------------ tools

export function registerIllustratorBrandTools(server: McpServer, router: BridgeRouter): void {
  const extract = async (artboardIndex?: number) => (await router.dispatch("illustrator", "ai.tokens.extract", { artboardIndex }, { timeoutMs: 120000 })).data as RawTokens & { document: string; colorSpace: string };

  server.tool(
    "ai_extract_tokens",
    "Design tokens of the open Illustrator file: colours actually used (fills, strokes, text; merged when nearly equal, ranked by area/" +
      "use, with swatch names), fonts and the type scale, with brand-kit roles guessed (fundo, superficie, texto, destaque; titulo, " +
      "corpo, rotulo). Output as JSON, CSS custom properties, a Tailwind config or a kit-de-marca.json (the brand kit every recipe " +
      "reads via kitPath). Check the roles: they are inferred from use.",
    {
      artboardIndex: z.number().int().min(0).optional().describe("Only this artboard (default the whole document)."),
      format: z.enum(["json", "css", "tailwind", "kit"]).optional().default("json"),
      outputPath: z.string().optional().describe("Write the result to this file (e.g. tokens.css, kit-de-marca.json)."),
      maxColors: z.number().int().min(2).max(40).optional().default(12)
    },
    async (params) => {
      try {
        const raw = await extract(params.artboardIndex);
        const t = summarizeTokens(raw, params.maxColors);
        const text = tokensAs(t, params.format);
        if (params.outputPath) {
          fs.mkdirSync(path.dirname(params.outputPath), { recursive: true });
          fs.writeFileSync(params.outputPath, text, "utf8");
        }
        return formatSuccessResponse({ document: raw.document, colorSpace: raw.colorSpace, format: params.format, written: params.outputPath ?? null, roles: t.roles, typeRoles: t.typeRoles, typeScale: t.typeScale, colors: t.colors, fonts: t.fonts, output: text.length < 6000 ? text : `${text.slice(0, 6000)}…` });
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );

  server.tool(
    "ai_style_guide",
    "Draws a style guide next to the artboard, on its own NON-PRINTING layer ('Guia de estilo (nao imprime)', redrawn on each call): " +
      "colour chips with hex and swatch name, a sample line per font with its sizes, and the margin as a dashed guide. Colours and " +
      "fonts come from the file (ai_extract_tokens) unless given.",
    {
      artboardIndex: z.number().int().min(0).optional().default(0),
      colors: z.array(z.object({ hex: z.string(), name: z.string().optional() })).optional(),
      fonts: z.array(z.object({ postScriptName: z.string(), sizes: z.array(z.number()).optional(), sample: z.string().optional() })).optional(),
      margins: z.number().min(0).optional().describe("Margin in pt to show as a dashed rectangle inside the artboard."),
      labelFont: z.string().optional().describe("PostScript name for the labels (default the app's)."),
      layerName: z.string().optional()
    },
    async (params) => {
      try {
        let colors = params.colors?.map((c) => ({ hex: norm(c.hex), name: c.name }));
        let fonts = params.fonts;
        if (!colors || !fonts) {
          const t = summarizeTokens(await extract(params.artboardIndex));
          colors ??= t.colors.map((c) => ({ hex: c.hex, name: c.swatch ?? c.roles.join("/") }));
          fonts ??= t.fonts.map((f) => ({ postScriptName: f.postScriptName, sizes: f.sizes }));
        }
        for (const c of colors) if (!HEX.test(c.hex)) throw new Error(`colour ${c.hex} must be '#RRGGBB'.`);
        const res = await router.dispatch("illustrator", "ai.styleGuide.draw", { ...params, colors, fonts }, { timeoutMs: 120000, undoGroup: "MCP: Style guide" });
        return formatSuccessResponse(res.data);
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );

  server.tool(
    "ai_check_contrast",
    "WCAG contrast: for colour pairs you give, or for every text frame of the open file against the filled shape under its centre " +
      "(else the white artboard). Ratio, AA/AAA (large text = 18 pt+), and the failures first with the nearest passing text colour " +
      "(darker or lighter). Gradients and images under text are not measured.",
    {
      pairs: z.array(z.object({ fg: z.string(), bg: z.string(), large: z.boolean().optional(), label: z.string().optional() })).optional(),
      level: z.enum(["AA", "AAA"]).optional().default("AA")
    },
    async (params) => {
      try {
        let pairs: Array<{ fg: string; bg: string; large?: boolean; label?: string; size?: number; font?: string; bgFrom?: string }> = params.pairs ?? [];
        if (!pairs.length) {
          const res = await router.dispatch("illustrator", "ai.contrast.pairs", {}, { timeoutMs: 120000 });
          pairs = ((res.data as { pairs: Array<{ text: string; fg: string; bg: string; size: number; font: string; bgFrom: string }> }).pairs ?? []).map((p) => ({ fg: p.fg, bg: p.bg, large: p.size >= 18, label: p.text, size: p.size, font: p.font, bgFrom: p.bgFrom }));
        }
        const rows = pairs.map((p) => {
          if (!HEX.test(p.fg) || !HEX.test(p.bg)) throw new Error(`pair ${p.label ?? ""}: colours must be '#RRGGBB'.`);
          const ratio = contrastRatio(norm(p.fg), norm(p.bg));
          const lv = wcag(ratio, !!p.large);
          const pass = params.level === "AAA" ? lv.AAA : lv.AA;
          let suggestion: string | undefined;
          if (!pass) {
            const need = (p.large ? 3 : 4.5) * (params.level === "AAA" ? 1.5 : 1);
            const [h, s, l] = rgbToHsl(hexToRgb(norm(p.fg)));
            const darker = luminance(norm(p.bg)) > 0.18;
            for (let i = 1; i <= 50; i++) {
              const cand = hslToHex(h, s, Math.max(0, Math.min(1, l + (darker ? -0.02 : 0.02) * i)));
              if (contrastRatio(cand, norm(p.bg)) >= need) {
                suggestion = cand;
                break;
              }
            }
          }
          return { label: p.label, fg: norm(p.fg), bg: norm(p.bg), bgFrom: p.bgFrom, size: p.size, ratio, ...lv, pass, suggestion };
        });
        rows.sort((a, b) => Number(a.pass) - Number(b.pass) || a.ratio - b.ratio);
        return formatSuccessResponse({ level: params.level, checked: rows.length, failing: rows.filter((r) => !r.pass).length, results: rows });
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );

  server.tool(
    "ai_check_text",
    "Finds forgotten placeholder text (lorem ipsum, XXX, 'Título aqui', 'seu texto', [brackets], TBD) in every text frame, overset " +
      "text, and words spelled more than one way (e-mail / email, café / cafe) — before sending a file to print or to the client.",
    { extraPatterns: z.array(z.string()).optional().describe("More regular expressions to flag (case-insensitive).") },
    async (params) => {
      try {
        const res = await router.dispatch("illustrator", "ai.text.check", { patterns: [...PLACEHOLDER_PATTERNS, ...(params.extraPatterns ?? [])] }, { timeoutMs: 120000 });
        const d = res.data as { frames: number; placeholders: unknown[]; overflow: unknown[]; words: Record<string, number> };
        const variants = spellingVariants(d.words);
        return formatSuccessResponse({ frames: d.frames, placeholders: d.placeholders, overflow: d.overflow, spellingVariants: variants, ok: !d.placeholders.length && !d.overflow.length && !variants.length });
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );

  server.tool(
    "ai_logo_stress_test",
    "Stress test of a logo before the logo package: copies the logo (artboard art or the selection) into a sheet at 16, 32 and 64 px " +
      "high, in its colours, in one colour and inverted on black, and exports it at 1x (look at it at 100 %) and 4x. Details that " +
      "close up or vanish at 16 px call for a simplified version (favicon, app icon). The source file is not changed.",
    {
      artboardIndex: z.number().int().min(0).optional().default(0),
      useSelection: z.boolean().optional(),
      heights: z.array(z.number().positive()).optional().default([16, 32, 64]),
      outputPath: z.string().describe("PNG path for the 1x sheet ('_4x' is added for the enlarged one)."),
      closeAfter: z.boolean().optional().default(true)
    },
    async (params) => {
      try {
        const res = await router.dispatch("illustrator", "ai.logo.stress", params, { timeoutMs: 120000 });
        const d = res.data as { file4x?: string };
        return buildImageToolResponse(res.data as Record<string, unknown>, { filePath: d.file4x, includeImageContent: !!d.file4x });
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );

  server.tool(
    "ai_prepress",
    "Prepress: cropMarks draws crop marks (Registration colour, 0.25 pt, offset from the trim) at every artboard corner on a 'Marcas " +
      "de corte' layer; overprintBlack sets plain black fills, strokes and text to overprint (the classic trap against white gaps " +
      "on misregistration; rich black is left alone). Check with View > Overprint Preview.",
    {
      operation: z.enum(["cropMarks", "overprintBlack"]),
      artboardIndex: z.number().int().min(0).optional(),
      length: z.number().positive().optional().describe("cropMarks: mark length in pt (default 18)."),
      offset: z.number().min(0).optional().describe("cropMarks: gap from the trim in pt (default 9; at least the bleed)."),
      strokeWidth: z.number().positive().optional(),
      fills: z.boolean().optional().describe("overprintBlack: also black fills (default true)."),
      documentName: z.string().optional()
    },
    async (params) => {
      try {
        const res = await router.dispatch("illustrator", "ai.prepress", params, { undoGroup: "MCP: Prepress" });
        return formatSuccessResponse(res.data);
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );

  server.tool(
    "ai_symbols",
    "Symbols: list (with instance counts), place an instance (x, y, scale %), replace every instance (or those of one symbol) with " +
      "another symbol, create a symbol from the selection, or expand instances back to art.",
    {
      operation: z.enum(["list", "place", "replace", "create", "expand"]),
      symbol: z.string().optional(),
      replacement: z.string().optional().describe("replace: the symbol to put in."),
      name: z.string().optional().describe("create: the new symbol's name."),
      x: z.number().optional().describe("Left in pt from the active artboard's left edge."),
      y: z.number().optional().describe("Top in pt from the active artboard's top edge (Y down)."),
      scale: z.number().positive().optional(),
      documentName: z.string().optional()
    },
    async (params) => {
      try {
        const res = await router.dispatch("illustrator", "ai.symbols", params, { undoGroup: "MCP: Symbols" });
        return formatSuccessResponse(res.data);
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );

  server.tool(
    "ai_links",
    "Placed images: list (file, missing), relink (all, those whose path contains 'from', or only missing ones) to a file ('to') or to the " +
      "same file name in another folder ('folder'), or embed them.",
    {
      operation: z.enum(["list", "relink", "embed"]).default("list"),
      from: z.string().optional(),
      to: z.string().optional(),
      folder: z.string().optional(),
      all: z.boolean().optional(),
      missingOnly: z.boolean().optional(),
      documentName: z.string().optional()
    },
    async (params) => {
      try {
        const res = await router.dispatch("illustrator", "ai.links", { ...params, folder: params.folder?.replace(/\\/g, "/") }, { undoGroup: "MCP: Links", timeoutMs: 120000 });
        return formatSuccessResponse(res.data);
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );

  server.tool(
    "ai_import_svg",
    "Imports an SVG (or other vector file) into the open document as editable paths in a group — not a linked or embedded image — at " +
      "x/y (top-left, pt) and optional width.",
    {
      filePath: z.string(),
      x: z.number().optional().describe("Left in pt from the active artboard's left edge."),
      y: z.number().optional().describe("Top in pt from the active artboard's top edge (Y down)."),
      width: z.number().positive().optional(),
      name: z.string().optional(),
      documentName: z.string().optional()
    },
    async (params) => {
      try {
        const res = await router.dispatch("illustrator", "ai.importSvg", params, { undoGroup: "MCP: Import SVG" });
        return formatSuccessResponse(res.data);
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );

  server.tool(
    "ai_color_ramp",
    "Tonal ramp (50–900) from a brand colour, added as swatches named '<name> 50' … '<name> 900' (same hue, lightness 96 % → 14 %), " +
      "with each step's contrast on white and on black so you know which steps carry text.",
    {
      color: z.string(),
      name: z.string().optional().default("Marca"),
      steps: z.number().int().min(3).max(12).optional().default(10),
      addSwatches: z.boolean().optional().default(true),
      documentName: z.string().optional()
    },
    async (params) => {
      try {
        if (!HEX.test(params.color)) throw new Error("color must be '#RRGGBB'.");
        const ramp = colorRamp(params.color, params.steps).map((r) => ({ ...r, onWhite: contrastRatio(r.hex, "#FFFFFF"), onBlack: contrastRatio(r.hex, "#000000") }));
        if (params.addSwatches) for (const r of ramp) await router.dispatch("illustrator", "ai.swatch.manage", { operation: "add", name: `${params.name} ${r.name}`, color: r.hex, documentName: params.documentName });
        return formatSuccessResponse({ base: norm(params.color), ramp, swatchesAdded: params.addSwatches ? ramp.length : 0 });
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );

  server.tool(
    "ai_recipe_isometric",
    "Recipe: puts the selected flat art onto an isometric face (top, left or right) with one exact matrix — the scale/shear/rotate " +
      "(SSR) method in one step — so icons, labels and patterns sit on the faces of an isometric box. Strokes scale with the art.",
    {
      face: z.enum(["top", "left", "right"]),
      documentName: z.string().optional()
    },
    async (params) => {
      try {
        const [a, b, c, d] = isoMatrix(params.face);
        const res = await router.dispatch("illustrator", "ai.recipe.isometric", { a, b, c, d, documentName: params.documentName }, { undoGroup: "MCP: Isometric" });
        return formatSuccessResponse({ face: params.face, matrix: [a, b, c, d], ...(res.data as object) });
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );

  server.tool(
    "ai_recipe_chart",
    "Recipe: chart from data as plain editable vector (not an Illustrator graph object): bar (vertical), barH (horizontal), line or " +
      "donut, with value labels, category labels and a 'nice' axis maximum. Colours from the list (or the brand ramp). Placed at x/y " +
      "(top-left, pt) in a box width × height.",
    {
      type: z.enum(["bar", "barH", "line", "donut"]),
      data: z.array(z.object({ label: z.string(), value: z.number() })).min(1).max(40),
      x: z.number().optional().default(40),
      y: z.number().optional().describe("Top in pt (default: 40 pt below the artboard top)."),
      width: z.number().positive().optional().default(480),
      height: z.number().positive().optional().default(300),
      colors: z.array(z.string()).optional().default(["#1D4ED8", "#60A5FA", "#93C5FD", "#F59E0B", "#10B981", "#EF4444"]),
      textColor: z.string().optional().default("#222222"),
      font: z.string().optional().describe("PostScript name."),
      fontSize: z.number().positive().optional().default(10),
      valueSuffix: z.string().optional().default(""),
      decimals: z.number().int().min(0).max(4).optional().default(0),
      documentName: z.string().optional()
    },
    async (params) => {
      try {
        for (const c of [...params.colors, params.textColor]) if (!HEX.test(c)) throw new Error(`colour ${c} must be '#RRGGBB'.`);
        const max = niceMax(Math.max(...params.data.map((d) => d.value)));
        const res = await router.dispatch("illustrator", "ai.recipe.chart", { ...params, max, colors: params.colors.map(norm), textColor: norm(params.textColor) }, { undoGroup: "MCP: Chart", timeoutMs: 60000 });
        return formatSuccessResponse({ axisMax: max, ...(res.data as object) });
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );

  server.tool(
    "ai_recipe_icon_grid",
    "Recipe: icon family consistency. 'grid' draws a keyline template on a non-printing layer (default 24 px: 2 px padding, square " +
      "20, circle 20, portrait 16x20, landscape 20x16) on each chosen artboard; 'audit' reads the icons on the artboards (or the " +
      "selection) and reports stroke widths, caps and joins that differ from the family's most common values (corner radii are not readable by script: check them by eye on the grid).",
    {
      operation: z.enum(["grid", "audit"]),
      size: z.number().positive().optional().default(24),
      padding: z.number().min(0).optional().default(2),
      artboards: z.array(z.number().int().min(0)).optional(),
      useSelection: z.boolean().optional(),
      documentName: z.string().optional()
    },
    async (params) => {
      try {
        const res = await router.dispatch("illustrator", "ai.recipe.iconGrid", params, { undoGroup: "MCP: Icon grid", timeoutMs: 60000 });
        return formatSuccessResponse(res.data);
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );
}
