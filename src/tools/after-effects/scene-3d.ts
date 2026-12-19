/**
 * Phase 5: 3D in After Effects 2027 (Advanced 3D renderer). ae_inspect_model reads a glTF/GLB on the server before it
 * goes into After Effects; ae_scene_3d sets up a scene (model, 360 environment light, floor, key light, camera) and adds
 * parametric meshes, PBR material presets, light presets and camera rigs. Probed live on After Effects 27.0.1.
 */
import { z } from "zod";
import * as fs from "node:fs";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { BridgeRouter } from "../../core/bridge-router.js";
import { formatErrorResponse, formatSuccessResponse } from "../../core/image-helper.js";
import { inspectModel } from "../../core/glb-inspect.js";
import { inspectFbx } from "../../core/fbx-inspect.js";
import { wrapLabelOnModel } from "../../core/model-label.js";
import { cinewareWarning, findCinema4D } from "../../core/c4d-detect.js";

const MaterialSchema = z
  .object({
    preset: z.enum(["metal", "plastico", "vidro-fosco", "ceramica", "borracha", "fosco"]).optional(),
    color: z.string().optional().describe("Base colour, #RRGGBB."),
    roughness: z.number().min(0).max(100).optional(),
    metallic: z.number().min(0).max(100).optional(),
    opacity: z.number().min(0).max(100).optional(),
    emission: z.string().optional().describe("Emission colour, #RRGGBB."),
    emissionIntensity: z.number().min(0).optional()
  })
  .describe("PBR material of a parametric mesh. A preset sets roughness/metallic/opacity; explicit values win.");

export function registerAeScene3d(server: McpServer, router: BridgeRouter): void {
  server.tool(
    "ae_inspect_model",
    "Reads a 3D model (.glb, .gltf or .fbx) without After Effects: meshes, triangles or polygons, vertices, materials, " +
      "textures (with pixel size for glTF; embedded or linked and found for FBX), animations, skinning and size, plus " +
      "warnings for what will make it heavy or wrong in After Effects (too many triangles, huge textures, several " +
      "animations, centimetre units, missing texture files, no textures). FBX also gives unitScaleFactor and " +
      "metresPerUnit, which ae_scene_3d uses to size the model. Run it before ae_scene_3d.",
    {
      filePath: z.string().describe("Path to the .glb, .gltf or .fbx."),
      maxTriangles: z.number().int().positive().optional().default(500000),
      maxTextureSide: z.number().int().positive().optional().default(4096)
    },
    async (params) => {
      try {
        if (!fs.existsSync(params.filePath)) throw new Error(`File not found: ${params.filePath}`);
        if (/\.fbx$/i.test(params.filePath)) {
          const fbx = inspectFbx(params.filePath);
          return formatSuccessResponse({ ...fbx, verdict: fbx.warnings.length ? "check the warnings" : "ok for After Effects" });
        }
        const report = inspectModel(params.filePath, { triangles: params.maxTriangles, textureSide: params.maxTextureSide });
        return formatSuccessResponse({ ...report, verdict: report.warnings.length ? "check the warnings" : "ok for After Effects" });
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );

  server.tool(
    "ae_scene_3d",
    "3D scenes with After Effects' Advanced 3D renderer (24+; built for 27). operation 'setup': renderer on, imports a " +
      "model (.glb/.gltf/.fbx/.obj) sized by modelHeight and resting on the floor, an environment light lit by a 360 image (equirectangular photo or HDRI), a floor that " +
      "receives shadows, a key spot light with shadows and a camera. 'mesh': a parametric mesh (cubo, esfera, plano, toro, " +
      "cone, cilindro) with dimensions, bevel and material. 'material': PBR preset or values on a parametric mesh (a " +
      "model's own materials are read-only to scripts). 'lighting': light preset (estudio = 3 points, contraluz, janela) " +
      "aimed at targetLayer. 'camera': rig (orbita = turntable around targetLayer, or an eased arc with degrees/startDegrees " +
      "and push to come closer; dolly, grua, paralaxe) over 'seconds'; cameras and lights aim at a model's visual centre. " +
      "'animate': product motion on a model or mesh (girar, mostrar-rotulo, entrada, flutuar; they combine). " +
      "'c4d': imports a Cinema 4D scene (.c4d) as a Cineware layer and reports the installed Cinema 4D versions (After " +
      "Effects 27 links only to Cinema 4D 2026). Never switch a comp with meshes to Classic 3D: that crashed After Effects " +
      "27.0.1. Check frames with ae_render_queue on a short work area (heavy 3D comps can time out ae_get_comp_frame_preview); " +
      "for a camera move, ae_audit_camera.",
    {
      operation: z.enum(["setup", "mesh", "material", "lighting", "camera", "animate", "c4d"]),
      compName: z.string().optional().describe("Composition (default: active). setup + newComp creates it with this name."),
      newComp: z.boolean().optional().default(false),
      width: z.number().int().positive().optional(),
      height: z.number().int().positive().optional(),
      duration: z.number().positive().optional(),
      frameRate: z.number().positive().optional(),
      modelPath: z.string().optional().describe("setup: model file to import. Run ae_inspect_model on it first."),
      modelScale: z.number().positive().optional().describe("setup: model scale in %. modelHeight is easier."),
      modelHeight: z
        .number()
        .positive()
        .optional()
        .describe("setup: height of the model on screen at the floor, in px, or a fraction of the frame height when 1 or less (0.4 = 40%)."),
      modelUnit: z
        .number()
        .positive()
        .optional()
        .describe("setup: metres per model unit. Read from the file for glTF (1) and FBX (UnitScaleFactor / 100); give it for OBJ."),
      onFloor: z.boolean().optional().default(true).describe("setup: rest the bottom of the model on the floor, centred."),
      envImagePath: z.string().optional().describe("setup: 360 image (equirectangular) that lights the scene and shows in reflections."),
      envIntensity: z.number().min(0).optional(),
      environment: z.boolean().optional().default(true),
      floor: z.boolean().optional().default(true),
      floorColor: z.string().optional(),
      background: z.string().optional().describe("setup: comp background colour, #RRGGBB (default: the floor colour, so the floor edge melts into it)."),
      floorY: z.number().optional().describe("setup: floor height in comp pixels (default 15% below centre)."),
      floorSize: z.number().positive().optional(),
      keyLight: z.boolean().optional().default(true),
      camera: z.boolean().optional().default(true),
      meshType: z.enum(["cubo", "esfera", "plano", "toro", "cone", "cilindro"]).optional(),
      name: z.string().optional(),
      dimensions: z.record(z.string(), z.number()).optional().describe("mesh: e.g. {width, height, depth} or {radius, sides}, {ringRadius, pipeRadius}."),
      bevel: z.number().min(0).optional().describe("mesh: rounded edge radius (cubo, cilindro)."),
      position: z.array(z.number()).length(3).optional(),
      orientation: z.array(z.number()).length(3).optional(),
      material: MaterialSchema.optional(),
      layerName: z.string().optional().describe("material: the mesh layer; animate: the model or mesh layer."),
      preset: z.enum(["estudio", "contraluz", "janela"]).optional(),
      targetLayer: z.string().optional().describe("lighting/camera: layer to aim at (default: comp centre)."),
      rig: z.enum(["orbita", "dolly", "grua", "paralaxe"]).optional(),
      seconds: z.number().positive().optional(),
      distance: z.number().positive().optional(),
      degrees: z.number().optional().describe("orbita: total turn (default 360; under 360 the arc is eased)."),
      startDegrees: z.number().optional().describe("orbita: angle at the start (e.g. -25 with degrees 50 swings from left to right of the front)."),
      push: z.number().min(0).max(0.7).optional().describe("orbita: also come closer while orbiting (0.2 = 20% closer at the end)."),
      motions: z
        .array(z.enum(["girar", "mostrar-rotulo", "entrada", "flutuar"]))
        .optional()
        .describe("animate: girar = full turns; mostrar-rotulo = starts turned away and swings the label front to the camera; entrada = drops in and settles; flutuar = gentle float and sway (expression)."),
      turns: z.number().positive().optional().describe("animate girar: number of turns over 'seconds'."),
      layerIndex: z.number().int().positive().optional(),
      c4dPath: z.string().optional().describe("c4d: the Cinema 4D scene file (.c4d) to bring in as a Cineware layer.")
    },
    async (params) => {
      try {
        if (params.operation === "mesh" && !params.meshType) throw new Error("mesh needs meshType.");
        if (params.operation === "material" && (!params.layerName || !params.material)) throw new Error("material needs layerName and material.");
        if (params.operation === "lighting" && !params.preset) throw new Error("lighting needs preset.");
        if (params.operation === "camera" && !params.rig) throw new Error("camera needs rig.");
        if (params.operation === "animate" && !params.layerName && !params.layerIndex) throw new Error("animate needs layerName.");
        if (params.operation === "c4d" && (!params.c4dPath || !/\.c4d$/i.test(params.c4dPath))) throw new Error("c4d needs c4dPath, a .c4d file.");
        let inspection: unknown;
        const sent: Record<string, unknown> = { ...params };
        if (params.operation === "setup" && params.modelPath && fs.existsSync(params.modelPath)) {
          if (/\.(glb|gltf)$/i.test(params.modelPath)) {
            const rep = inspectModel(params.modelPath);
            inspection = { triangles: rep.triangles, animations: rep.animations, size: rep.size, warnings: rep.warnings };
            if (params.modelUnit === undefined) sent.modelUnit = 1;
          } else if (/\.fbx$/i.test(params.modelPath)) {
            const rep = inspectFbx(params.modelPath);
            inspection = { polygons: rep.polygons, animations: rep.animations, sizeMetres: rep.sizeMetres, unitScaleFactor: rep.unitScaleFactor, warnings: rep.warnings };
            if (params.modelUnit === undefined) sent.modelUnit = rep.metresPerUnit;
          } else if (/\.obj$/i.test(params.modelPath) && params.modelUnit === undefined && params.modelHeight !== undefined) {
            inspection = { warnings: ["OBJ has no unit: modelHeight assumes metres; pass modelUnit (0.01 for centimetres) if the size is off by 100x."] };
          }
        }
        const res = await router.dispatch("after-effects", "ae.scene3d", sent, { timeoutMs: 180000, undoGroup: `MCP: 3D ${params.operation}` });
        let c4dInfo: { installed: { version: string; folder: string }[]; warning: string | null } | undefined;
        if (params.operation === "c4d") {
          const installs = findCinema4D();
          const aeMajor = Number(String((res.data as { aeVersion?: string })?.aeVersion ?? "").split(".")[0]) || undefined;
          c4dInfo = { installed: installs.map((i) => ({ version: i.version, folder: i.folder })), warning: cinewareWarning(aeMajor, installs) };
        }
        return formatSuccessResponse({
          ...(res.data as object),
          ...(inspection ? { modelCheck: inspection } : {}),
          ...(c4dInfo ? { cinema4d: c4dInfo } : {}),
          next: "Check frames: ae_get_comp_frame_preview, or ae_render_queue on a short work area when the 3D comp is heavy."
        });
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );

  server.tool(
    "ae_product_label",
    "Puts a printed label on a round product model (can, bottle, jar, tube) for After Effects: reads the FBX, finds the " +
      "body (the tallest mesh) and its straight wall, wraps the label image around it (the middle of the image faces " +
      "the camera) and writes a new .glb in metres with the label and a metal finish for the rest. After Effects 27.0 " +
      "cannot change an imported model's materials by script, so the label goes into the file. Returns the aspect the " +
      "label art needs (circumference / wall height) and warns when the image is stretched. Then ae_scene_3d setup " +
      "with modelPath = outPath. Tested live on After Effects 27.0.1 with a real soda can FBX.",
    {
      modelPath: z.string().describe("Binary .fbx of the product."),
      labelPath: z.string().describe("Label art, PNG or JPEG, as wide as the circumference (the answer gives labelAspect; 4096 px wide is plenty)."),
      outPath: z.string().optional().describe("Where to write the .glb (default: next to the model, <name>_rotulo.glb)."),
      meshName: z.string().optional().describe("Mesh that gets the label (default: the tallest)."),
      band: z.array(z.number().min(0).max(1)).length(2).optional().describe("Label band as fractions of the body height from the bottom, e.g. [0.12, 0.86] (default: the straight wall)."),
      front: z.enum(["+z", "-z", "+x", "-x"]).optional().default("+z"),
      mirror: z.boolean().optional().default(false).describe("Flip the wrap when the text reads mirrored."),
      labelMetallic: z.number().min(0).max(1).optional().default(0.35),
      labelRoughness: z.number().min(0).max(1).optional().default(0.32),
      metalColor: z.string().optional().describe("Colour of the unlabelled metal, #RRGGBB (default aluminium #C8CBD1).")
    },
    async (params) => {
      try {
        if (!fs.existsSync(params.modelPath)) throw new Error(`Model not found: ${params.modelPath}`);
        const out = params.outPath ?? params.modelPath.replace(/\.fbx$/i, "_rotulo.glb");
        const rep = wrapLabelOnModel({ ...params, band: params.band as [number, number] | undefined, outPath: out });
        return formatSuccessResponse({
          ...rep,
          next: `ae_scene_3d { operation: "setup", newComp: true, modelPath: "${out.replace(/\\/g, "/")}", modelHeight: 0.5 } then animate (mostrar-rotulo) and camera (orbita with degrees 50, push 0.2).`
        });
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );
}
