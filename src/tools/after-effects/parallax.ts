/**
 * ae_parallax_scene: photos as planes in 3D depth in front of one camera (2.5D parallax). Each plane is scaled so it
 * looks framed from the first frame and never shows an edge while the camera moves; text planes sit between them
 * (behind a cut-out person, in front of the landscape) with a letter reveal or a crossing move.
 */
import { z } from "zod";
import * as fs from "node:fs";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { BridgeRouter } from "../../core/bridge-router.js";
import { formatErrorResponse, formatSuccessResponse } from "../../core/image-helper.js";
import { resolveKit } from "../../core/brand-kit.js";

const PlaneSchema = z.object({
  path: z.string().describe("Image file. A person or object: a cut-out PNG with transparency."),
  name: z.string().optional(),
  depth: z
    .number()
    .describe("Distance behind the focus plane in px (0 = focus plane; 3000 = far sky; negative = closer to the camera). Planes far apart move apart more."),
  fit: z
    .enum(["cobrir", "altura"])
    .optional()
    .default("cobrir")
    .describe("cobrir = fills the frame (landscape, sky, background); altura = sized by 'height' (a person, an object)."),
  height: z.number().min(0.05).max(2).optional().describe("altura: height on screen as a fraction of the frame (default 0.9)."),
  align: z.enum(["base", "centro"]).optional().default("base").describe("altura: base = bottom edge below the frame (half-body cut-outs)."),
  x: z.number().min(-0.5).max(1.5).optional().describe("Horizontal centre on screen, 0 to 1 (default 0.5)."),
  y: z.number().min(-0.5).max(1.5).optional().describe("Vertical centre on screen, 0 to 1 (centro, cobrir).")
});

const TextSchema = z.object({
  text: z.string(),
  name: z.string().optional(),
  depth: z.number().optional().default(400).describe("Between the person (0) and the background: e.g. 400."),
  size: z.number().positive().optional().default(160).describe("Size on screen in px at the first frame."),
  font: z.string().optional().describe("PostScript name (default: the kit's title font)."),
  color: z.string().optional().describe("#RRGGBB (default: white)."),
  x: z.number().optional().describe("Centre on screen, 0 to 1 (default 0.5)."),
  y: z.number().optional().describe("Centre on screen, 0 to 1 (default 0.4)."),
  tracking: z.number().optional(),
  animation: z
    .enum(["letras", "atravessar", "letras-e-deriva", "nenhuma"])
    .optional()
    .default("letras")
    .describe("letras = letters rise and fade in; atravessar = crosses the frame from right to left (behind the person when deeper); letras-e-deriva = reveal, then drifts slowly."),
  start: z.number().min(0).optional().describe("Seconds (default 0.4)."),
  seconds: z.number().positive().optional().describe("atravessar: crossing time (default: to the end)."),
  reveal: z.boolean().optional().describe("atravessar: also reveal letter by letter (default true)."),
  fixo: z
    .boolean()
    .optional()
    .describe("Locked to the screen (2D, ignores depth): for a signature or a line that must not drift with the camera.")
});

export function registerAeParallax(server: McpServer, router: BridgeRouter): void {
  server.tool(
    "ae_parallax_scene",
    "2.5D parallax from photos in After Effects: each image becomes a plane at its own depth in front of one camera " +
      "(a landscape or sky far back, a cut-out person or product in front), scaled so it looks framed from the first " +
      "frame and never shows an edge during the move; text planes go in between (e.g. a title that crosses behind the " +
      "person) with a letter reveal. Camera moves: empurrar (push in), lateral, empurrar-lateral (default), subir, " +
      "afastar, orbita (short arc), parada. Optional depth of field on a focus plane. A new comp uses Classic 3D (fast " +
      "for image planes). Use photos: a landscape or scene photo (ps_recipe_parallax_planes splits sky, ground and " +
      "person into planes for more depth) and a cut-out from ps_recipe_remove_background. Warns when a photo is " +
      "enlarged past its pixels.",
    {
      compName: z.string().optional().default("Paralaxe"),
      newComp: z.boolean().optional().default(true),
      width: z.number().int().positive().optional().default(1920),
      height: z.number().int().positive().optional().default(1080),
      duration: z.number().positive().optional().default(8),
      frameRate: z.number().positive().optional().default(30),
      planes: z.array(PlaneSchema).min(1).describe("Back to front order is not needed: depth decides."),
      texts: z.array(TextSchema).optional(),
      move: z.enum(["empurrar", "lateral", "empurrar-lateral", "subir", "afastar", "orbita", "parada"]).optional().default("empurrar-lateral"),
      amount: z.number().min(0).max(1.5).optional().default(0.5).describe("Strength of the move (0.5 = gentle, 1 = strong)."),
      focus: z.string().optional().describe("Plane or text name to keep sharp: turns on depth of field."),
      blur: z.number().min(0).max(1).optional().describe("Depth of field strength (default 0.5)."),
      renderer: z.enum(["classico", "avancado"]).optional().default("classico"),
      kitPath: z.string().optional().describe("kit-de-marca.json or 'estilo:<id>': title font and text colour.")
    },
    async (params) => {
      try {
        for (const p of params.planes) if (!fs.existsSync(p.path)) throw new Error(`Image not found: ${p.path}`);
        const kit = resolveKit({ kitPath: params.kitPath });
        const payload = {
          ...params,
          fonts: kit.fonts,
          texts: (params.texts ?? []).map((t) => ({ ...t, color: t.color ?? (params.kitPath ? kit.colors.texto : "#FFFFFF") }))
        };
        const res = await router.dispatch("after-effects", "ae.parallax", payload, { timeoutMs: 180000, undoGroup: "MCP: paralaxe" });
        const data = res.data as { warnings?: string[]; texts?: Array<{ font?: string }> };
        const wanted = new Set((params.texts ?? []).map((t) => t.font ?? kit.fonts.titulo));
        const fontMiss = (data.texts ?? []).filter((t) => t.font && !wanted.has(t.font)).map((t) => t.font);
        if (fontMiss.length) data.warnings = [...(data.warnings ?? []), `Font substituted: ${fontMiss.join(", ")}. Install the font or pass another PostScript name.`];
        return formatSuccessResponse({
          ...data,
          next: "Check frames at the start, middle and end (ae_get_comp_frame_preview) for edges and for the text passing behind the person; then ae_render_queue."
        });
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );
}
