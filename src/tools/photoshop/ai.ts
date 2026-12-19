/**
 * Photoshop AI tools, registered only when the AI features setting allows them (core/ai-policy.ts):
 *   free     ps_content_aware_fill, ps_sky_replacement  (run on this computer, no generative credits)
 *   credits  ps_generative                              (Firefly: spends the person's Adobe generative credits)
 * The catalog (core/tool-catalog.ts) drops the tools the setting forbids before they reach the client.
 */
import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { BridgeRouter } from "../../core/bridge-router.js";
import { formatErrorResponse, formatSuccessResponse } from "../../core/image-helper.js";
import { creditsAllowed, creditsDisabledError } from "../../core/ai-policy.js";

const box = z
  .object({ x: z.number(), y: z.number(), width: z.number().positive(), height: z.number().positive() })
  .describe("Area in document px (x/y = top-left).");

/** Error for a credit-spending call without the person's consent (checked before anything is sent to Photoshop). */
export function consentError(): Error & { code: string } {
  const err = new Error(
    "This spends the person's Adobe generative credits. Ask them first (what will be generated, and that it uses credits); " +
      "after a yes call again with confirmCredits: true."
  ) as Error & { code: string };
  err.code = "CONSENT_REQUIRED";
  return err;
}

export function registerPhotoshopAiTools(server: McpServer, router: BridgeRouter): void {
  server.tool(
    "ps_content_aware_fill",
    "AI, free (no generative credits; runs on this computer): Content-Aware Fill on a pixel layer — removes an object or " +
      "fills a hole from the surrounding pixels. Area: the current selection, or bounds { x, y, width, height }; expand grows it " +
      "a few px so no edge is left. Works on a copy of the layer by default (onCopy), so the original stays below.",
    {
      layerId: z.number().int().optional(),
      layerName: z.string().optional().describe("Pixel layer to fill (default: the active layer)."),
      artboard: z.string().optional(),
      bounds: box.optional(),
      expand: z.number().min(0).max(200).optional().default(4).describe("Grow the area by this many px before filling."),
      colorAdaptation: z.boolean().optional().default(true),
      onCopy: z.boolean().optional().default(true).describe("Fill a duplicate named '<layer> (preenchido)'; false fills the layer itself."),
      newLayerName: z.string().optional()
    },
    async (params) => {
      try {
        const res = await router.dispatch("photoshop", "ps.ai.contentAwareFill", params, { undoGroup: "MCP: Content-Aware Fill", timeoutMs: 60000 });
        return formatSuccessResponse(res.data);
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );

  server.tool(
    "ps_sky_replacement",
    "AI, free (no generative credits; runs on this computer): Edit > Sky Replacement on a photo layer. Detects the sky and " +
      "puts in Photoshop's built-in blue sky, or your own image (skyFile). Result: an editable 'Sky Replacement Group' (sky, " +
      "foreground lighting and colour layers, masks) above the photo, or a duplicate of the photo (output duplicateLayer).",
    {
      layerId: z.number().int().optional(),
      layerName: z.string().optional().describe("Photo layer (default: the active layer)."),
      artboard: z.string().optional(),
      skyFile: z.string().optional().describe("Absolute path of a sky image (jpg/png/psd). Default: built-in preset BlueSky001."),
      presetId: z.string().optional().describe("Advanced: id of a built-in sky preset (with presetName)."),
      presetName: z.string().optional(),
      shiftEdge: z.number().min(-100).max(100).optional().default(0),
      fadeEdge: z.number().min(0).max(100).optional().default(50),
      brightness: z.number().min(-100).max(100).optional().default(0),
      temperature: z.number().min(-100).max(100).optional().default(0),
      lightingMode: z.enum(["multiply", "screen"]).optional().default("multiply"),
      lightingAdjustment: z.number().min(0).max(100).optional().default(50).describe("Foreground lighting, %."),
      edgeLighting: z.number().min(0).max(100).optional().default(0),
      colorAdjustment: z.number().min(0).max(100).optional().default(50).describe("Harmonize the foreground with the sky colour, %."),
      output: z.enum(["newLayers", "duplicateLayer"]).optional().default("newLayers")
    },
    async (params) => {
      try {
        const res = await router.dispatch("photoshop", "ps.ai.skyReplacement", params, { undoGroup: "MCP: Sky Replacement", timeoutMs: 120000 });
        return formatSuccessResponse(res.data);
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );

  server.tool(
    "ps_generative",
    "AI with CREDITS (Adobe Firefly; spends the person's generative credits; needs an Adobe account with a plan that has them). " +
      "ASK THE PERSON FIRST and send confirmCredits: true only after a yes. operation fill = Generative Fill with a prompt in " +
      "the selection or bounds; remove = Generative Remove of what is selected; expand = Generative Expand (adds expandBy px " +
      "on each side and fills them, optional prompt); generate = Generate Image in the selection/bounds or the whole canvas. " +
      "The result is a Generative layer with variations in the Properties panel. For removing objects without credits use ps_content_aware_fill.",
    {
      operation: z.enum(["fill", "remove", "expand", "generate"]),
      prompt: z.string().optional().describe("Required for fill and generate; optional for expand; ignored for remove."),
      bounds: box.optional(),
      expand: z.number().min(0).max(200).optional().describe("fill/remove: grow the selection by this many px."),
      expandBy: z
        .object({ left: z.number().min(0).optional(), top: z.number().min(0).optional(), right: z.number().min(0).optional(), bottom: z.number().min(0).optional() })
        .optional()
        .describe("expand: px to add on each side."),
      layerId: z.number().int().optional(),
      layerName: z.string().optional(),
      waitMs: z.number().int().min(5000).max(180000).optional().default(90000).describe("How long to wait for Firefly to finish."),
      confirmCredits: z.boolean().optional().describe("true only after the person agreed to spend generative credits on this.")
    },
    async (params) => {
      try {
        if (!creditsAllowed()) throw creditsDisabledError("ps_generative");
        if (params.confirmCredits !== true) throw consentError();
        const res = await router.dispatch("photoshop", "ps.ai.generative", params, {
          undoGroup: `MCP: Generative ${params.operation}`,
          timeoutMs: Math.min(200000, (params.waitMs ?? 90000) + 30000)
        });
        return formatSuccessResponse(res.data);
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );
}
