/**
 * ae_build_graphics_templates (phase 4): builds the six base templates of pr_plan_graphics in After Effects (counter,
 * list, choice, quote, name, call to action; horizontal and vertical) and exports them as .mogrt.
 */
import { z } from "zod";
import * as fs from "node:fs";
import * as path from "node:path";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { BridgeRouter } from "../../core/bridge-router.js";
import { formatErrorResponse, formatSuccessResponse } from "../../core/image-helper.js";
import { GRAPHIC_TEMPLATES, GRAPHIC_TYPES, GRAPHICS_TEMPLATES_DIR, SIZE_FIELD, templatePath, type GraphicType } from "../premiere/graphics.js";
import { setMogrtSliderRanges } from "../../core/mogrt-zip.js";

const SIZES = { horizontal: [1920, 1080], vertical: [1080, 1920] } as const;

export function registerAeGraphicsTemplates(server: McpServer, router: BridgeRouter): void {
  server.tool(
    "ae_build_graphics_templates",
    "Builds the base Motion Graphics templates used by pr_plan_graphics — counter (counts up to the number), list (title + " +
      "up to 4 items), choice (split screen with 'OU'), quote, name (lower third) and call to action (pill) — for 16:9 and " +
      "9:16, and exports them as .mogrt. Each has editable texts, an accent colour, position sliders (% of the frame) and a size slider in % (vertical is already 35% bigger, since a phone shows it small), " +
      "and keeps its in/out animation when the clip gets longer in Premiere. Needs After Effects open with an empty or " +
      "saved project (it creates a new project and saves it next to the templates). Use the brand's Adobe Fonts font so " +
      "the export does not stop on a font dialog.",
    {
      types: z.array(z.enum(GRAPHIC_TYPES)).optional().describe("Default: all six."),
      orientations: z.array(z.enum(["horizontal", "vertical"])).optional().default(["horizontal", "vertical"]),
      outputDir: z.string().optional().describe("Default: the built-in templates folder that pr_plan_graphics reads."),
      font: z.string().optional().default("Montserrat-SemiBold").describe("PostScript name for the texts (Adobe Fonts)."),
      fontBold: z.string().optional().describe("PostScript name for titles and numbers (default: font)."),
      accent: z.string().optional().default("#FFC107"),
      text: z.string().optional().default("#FFFFFF"),
      plate: z.string().optional().default("#111111"),
      allowLocalFonts: z.boolean().optional().default(false)
    },
    async (params) => {
      try {
        const outDir = params.outputDir ?? GRAPHICS_TEMPLATES_DIR;
        fs.mkdirSync(outDir, { recursive: true });
        const projectPath = path.join(outDir, "graficos_mcp.aep");
        const info = (await router.dispatch("after-effects", "ae.project.getInfo", {}, { timeoutMs: 30000 })).data as { projectFile: string | null; numItems: number };
        const ours = info.projectFile && path.resolve(info.projectFile).toLowerCase() === path.resolve(projectPath).toLowerCase();
        if (info.projectFile && !ours) throw new Error(`After Effects has '${info.projectFile}' open. Save and close it (or open an empty project) before building the templates.`);
        if (!info.projectFile && info.numItems > 0) throw new Error("After Effects has an unsaved project with items. Save it or close it first; the templates are built in a new project.");
        await router.dispatch("after-effects", "ae.project.manage", { operation: "new", discardChanges: !!ours }, { timeoutMs: 30000 });
        const types = (params.types ?? [...GRAPHIC_TYPES]) as GraphicType[];
        const built: Array<{ type: GraphicType; orientation: string; comp: string; fields: unknown[]; fonts: string[]; errors: string[] }> = [];
        for (const o of params.orientations) {
          const [w, h] = SIZES[o];
          for (const t of types) {
            const name = path.basename(templatePath(t, o), ".mogrt");
            const r = (await router.dispatch(
              "after-effects",
              "ae.graphics.template",
              { type: t, width: w, height: h, compName: name, font: params.font, fontBold: params.fontBold, accent: params.accent, text: params.text, plate: params.plate },
              { timeoutMs: 120000, undoGroup: "MCP: Graphics templates" }
            )).data as { compName: string; mogrtFields: unknown[]; fonts: string[]; expressionErrors: string[] };
            built.push({ type: t, orientation: o, comp: r.compName, fields: r.mogrtFields, fonts: r.fonts, errors: r.expressionErrors });
          }
        }
        await router.dispatch("after-effects", "ae.project.manage", { operation: "save", filePath: projectPath }, { timeoutMs: 60000 });
        const files: string[] = [];
        const failed: Array<{ comp: string; error: string }> = [];
        for (const b of built) {
          const out = templatePath(b.type, b.orientation as "horizontal" | "vertical", outDir);
          try {
            await router.dispatch(
              "after-effects",
              "ae.mogrt.export",
              { compName: b.comp, outputPath: out, templateName: b.comp, allowLocalFonts: params.allowLocalFonts, properties: b.fields },
              { timeoutMs: 120000 }
            );
            // After Effects writes the slider's UI range (0-100); Premiere would clamp "Tamanho (%)" there
            setMogrtSliderRanges(out, { [SIZE_FIELD]: [0, 300] });
            files.push(out);
          } catch (e) {
            failed.push({ comp: b.comp, error: String((e as Error).message ?? e).slice(0, 300) });
            if (/MOGRT_LOCAL_FONTS/.test(String((e as Error).message))) break;
          }
        }
        return formatSuccessResponse({
          exported: files.length,
          files,
          failed,
          project: projectPath,
          expressionErrors: built.filter((b) => b.errors.length).map((b) => ({ comp: b.comp, errors: b.errors })),
          fonts: [...new Set(built.flatMap((b) => b.fonts))],
          fields: Object.fromEntries(types.map((t) => [t, [...GRAPHIC_TEMPLATES[t].fields, "Posicao X (%)", "Posicao Y (%)", "Cor de destaque", ...(GRAPHIC_TEMPLATES[t].full ? [] : ["Tamanho (%)"])]])),
          next: "Look at one comp with ae_get_comp_frame_preview, then place a plan with pr_plan_graphics apply: true."
        });
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );
}
