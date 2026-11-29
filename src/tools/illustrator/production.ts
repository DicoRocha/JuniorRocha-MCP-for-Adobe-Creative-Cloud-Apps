/**
 * Illustrator production tools (1.16): preflight, style-preserving text and font replacement, detailed
 * inspection, find-and-modify in one pass and path cleanup. Handlers: ai-handlers.jsx (__aiProduction).
 */
import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { BridgeRouter } from "../../core/bridge-router.js";
import { formatErrorResponse, formatSuccessResponse } from "../../core/image-helper.js";

const Target = {
  uuids: z.array(z.string()).optional().describe("Object uuids from ai_find_objects (most reliable)."),
  itemNames: z.array(z.string()).optional().describe("Object names."),
  layerName: z.string().optional().describe("Every top-level object in this layer."),
  useSelection: z.boolean().optional().default(true).describe("Use the current selection when nothing else is given."),
  artboardIndex: z.number().int().min(0).optional().describe("Artboard for coordinates (default: active artboard).")
};

const Color = z.union([
  z.string().describe("Hex '#RRGGBB'"),
  z.object({ r: z.number().min(0).max(255), g: z.number().min(0).max(255), b: z.number().min(0).max(255) })
]);

export function registerIllustratorProduction(server: McpServer, router: BridgeRouter): void {
  const run = (action: string) => async (params: Record<string, unknown>) => {
    try {
      const res = await router.dispatch("illustrator", action, params);
      return formatSuccessResponse(res.data);
    } catch (err) {
      return formatErrorResponse(err);
    }
  };

  server.tool(
    "ai_preflight",
    "Production check of an Illustrator document before delivery, in one pass, read only. intent 'print' (default) or " +
      "'screen' sets the thresholds. Reports, each with a count and the affected objects (uuid): images below minPpi " +
      "(effective resolution after scaling), missing links, embedded images, RGB colour or RGB images in a CMYK document, " +
      "white set to overprint, registration colour on artwork, strokes thinner than minStroke, text smaller than minTextSize, " +
      "text that does not fit its frame, empty text frames, stray points, hidden objects and objects outside every artboard; " +
      "plus the document's colour mode, raster-effects resolution, spot colours and fonts used. Bleed cannot be read by script.",
    {
      intent: z.enum(["print", "screen"]).optional().default("print"),
      minPpi: z.number().int().positive().optional().describe("Default 300 print / 72 screen."),
      minTextSize: z.number().positive().optional().describe("pt. Default 6 print / 8 screen."),
      minStroke: z.number().positive().optional().describe("pt. Default 0.25 print / 0.5 screen.")
    },
    run("ai.preflight")
  );

  server.tool(
    "ai_replace_text",
    "Find and replace text inside Illustrator text frames, keeping the formatting: each replacement takes the style of the " +
      "first character it replaces (font, size, colour, tracking). Use it for language versions, price or date updates and " +
      "typo fixes instead of retyping a frame (which loses mixed styles). Scope: uuids / itemNames, one artboard " +
      "(artboardIndex: duplicate the artboard with ai_manage_artboards, then translate only the copy), or every text frame of the document. Locked or hidden frames are skipped and listed. Reports frames that overflow after the change.",
    {
      search: z.string().min(1),
      replace: z.string(),
      caseSensitive: z.boolean().optional().default(false),
      wholeWord: z.boolean().optional().default(false),
      occurrences: z.enum(["all", "first"]).optional().default("all"),
      uuids: z.array(z.string()).optional(),
      itemNames: z.array(z.string()).optional(),
      artboardIndex: z.number().int().min(0).optional().describe("Only the text frames on this artboard: a language version on a duplicated artboard.")
    },
    run("ai.text.replace")
  );

  server.tool(
    "ai_replace_font",
    "Replace one font with another everywhere in an Illustrator document (Find Font), leaving the other fonts of mixed " +
      "frames untouched. findFontFamily (+ optional findFontStyle) matches what the text uses, installed or not; the new " +
      "font by PostScript name (replaceFont) or family + style. Use it to apply a brand font or fix missing fonts.",
    {
      findFontFamily: z.string().min(1),
      findFontStyle: z.string().optional().describe("Only this style (e.g. 'Bold'); empty = every style of the family."),
      replaceFont: z.string().optional().describe("PostScript name, e.g. 'Montserrat-Bold'."),
      replaceFontFamily: z.string().optional(),
      replaceFontStyle: z.string().optional()
    },
    run("ai.text.replaceFont")
  );

  server.tool(
    "ai_inspect_objects",
    "Read everything about objects in Illustrator, read only: visible bounds (with stroke and effects) and geometric " +
      "bounds (path only: use these to size new geometry), opacity, blend mode; paths: fill and stroke (rgb/cmyk/spot/" +
      "gradient stops/pattern), stroke width, dashes, caps, joins, overprint, points, area, clipping; groups: children and " +
      "clipping; text: kind, contents, overflow, justification and font runs (family, style, PostScript name, size, leading, " +
      "tracking, colour); images: effective ppi, linked file or missing link. Use before matching or rebuilding a design.",
    { ...Target, maxRuns: z.number().int().min(1).max(200).optional().describe("Text: maximum font runs per frame (default 30).") },
    run("ai.item.inspect")
  );

  server.tool(
    "ai_modify_matching",
    "Change MANY objects in one call: every object that matches 'where' gets 'set'. where: typename, name, nameContains, " +
      "layerName, artboardIndex, fillColor / strokeColor ('#RRGGBB'), fontFamily (+fontStyle), textContains, maxStrokeWidth " +
      "(nested objects included). set: fillColor, strokeColor, strokeWidth, opacity (0-100), hidden, locked, and for text " +
      "font (PostScript) or fontFamily + fontStyle, fontSize. Locked or hidden objects are skipped (unless set changes " +
      "hidden/locked). dryRun counts the matches without changing anything. Examples: every '#E30613' fill to the new brand " +
      "red; every text in Arial to the brand font; every hairline stroke to 0.5 pt.",
    {
      where: z.object({
        typename: z.string().optional(),
        name: z.string().optional(),
        nameContains: z.string().optional(),
        layerName: z.string().optional(),
        artboardIndex: z.number().int().min(0).optional(),
        fillColor: z.string().optional(),
        strokeColor: z.string().optional(),
        fontFamily: z.string().optional(),
        fontStyle: z.string().optional(),
        textContains: z.string().optional(),
        maxStrokeWidth: z.number().optional()
      }),
      set: z.object({
        fillColor: Color.optional(),
        strokeColor: Color.optional(),
        strokeWidth: z.number().min(0).optional(),
        opacity: z.number().min(0).max(100).optional(),
        hidden: z.boolean().optional(),
        locked: z.boolean().optional(),
        font: z.string().optional(),
        fontFamily: z.string().optional(),
        fontStyle: z.string().optional(),
        fontSize: z.number().positive().optional()
      }),
      dryRun: z.boolean().optional().default(false)
    },
    run("ai.item.modifyMatching")
  );

  server.tool(
    "ai_cleanup_path",
    "Clean up messy or hand-drawn paths (traced, scanned, drawn with the pencil). mode 'simplify' rebuilds the path with " +
      "fewer anchors that stay within tolerance (pt) of the original, then smooths the handles; 'smooth' keeps the anchors " +
      "and only evens out the curves. Points sharper than cornerAngle (degrees, default 100) stay corners. This EDITS the " +
      "geometry: duplicate the original first when it must be kept. Groups and compound paths are entered.",
    {
      ...Target,
      mode: z.enum(["simplify", "smooth"]).optional().default("simplify"),
      tolerance: z.number().min(0.05).max(50).optional().default(1).describe("simplify: maximum distance from the original (pt)."),
      smoothing: z.number().min(0).max(1.5).optional().default(1).describe("Handle length: 0 = straight segments, 1 = smooth."),
      cornerAngle: z.number().min(0).max(180).optional().default(100)
    },
    run("ai.path.cleanup")
  );
}
