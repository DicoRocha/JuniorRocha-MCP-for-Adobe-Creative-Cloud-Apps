import { afterEach, describe, expect, it } from "vitest";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { ToolCatalog } from "../../src/core/tool-catalog.js";
import { AI_TOOLS, aiStatus, currentAiLevel, isToolAllowedByAi, parseAiLevel, parseFlag } from "../../src/core/ai-policy.js";
import { registerPhotoshopAiTools } from "../../src/tools/photoshop/ai.js";
import { registerPhotoshopRecipes } from "../../src/tools/photoshop/recipes.js";
import type { BridgeRouter } from "../../src/core/bridge-router.js";

process.env.JRADB_MCP_USAGE_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "ia-"));
process.env.JRADB_MCP_SKILLS_GATE = "off";

type Call = { app: string; action: string; params: Record<string, unknown> };

function build(level: string | undefined) {
  if (level === undefined) delete process.env.JRADB_MCP_AI;
  else process.env.JRADB_MCP_AI = level;
  const calls: Call[] = [];
  const router = {
    dispatch: async (app: string, action: string, params: Record<string, unknown>) => {
      calls.push({ app, action, params });
      return { ok: true, data: { action } };
    }
  } as unknown as BridgeRouter;
  const catalog = new ToolCatalog();
  const server = catalog.wrap(new McpServer({ name: "t", version: "1" }));
  registerPhotoshopAiTools(server, router);
  registerPhotoshopRecipes(server, router);
  return { catalog, calls };
}

function parse(res: unknown): { ok?: boolean; error?: { code?: string } } {
  const text = (res as { content: Array<{ text: string }> }).content[0].text;
  return JSON.parse(text);
}

const aiNames = (c: ToolCatalog) => c.names().filter((n) => n in AI_TOOLS).sort();

afterEach(() => {
  delete process.env.JRADB_MCP_AI;
  delete process.env.JRADB_MCP_AI_LOCAL;
  delete process.env.JRADB_MCP_AI_CREDITS;
});

describe("AI checkboxes of the extension settings", () => {
  it("credits ticked gives credits; local unticked gives off; nothing set gives free", () => {
    expect(currentAiLevel()).toBe("free");
    process.env.JRADB_MCP_AI_LOCAL = "true";
    process.env.JRADB_MCP_AI_CREDITS = "false";
    expect(currentAiLevel()).toBe("free");
    process.env.JRADB_MCP_AI_CREDITS = "true";
    expect(currentAiLevel()).toBe("credits");
    process.env.JRADB_MCP_AI_LOCAL = "false";
    expect(currentAiLevel()).toBe("credits");
    process.env.JRADB_MCP_AI_CREDITS = "false";
    expect(currentAiLevel()).toBe("off");
  });

  it("JRADB_MCP_AI wins when set; an unfilled placeholder is ignored", () => {
    process.env.JRADB_MCP_AI_CREDITS = "true";
    process.env.JRADB_MCP_AI = "free";
    expect(currentAiLevel()).toBe("free");
    process.env.JRADB_MCP_AI = "${user_config.ai_features}";
    expect(currentAiLevel()).toBe("credits");
    expect(aiStatus().raw).toBeNull();
    process.env.JRADB_MCP_AI_CREDITS = "${user_config.ai_credits}";
    expect(currentAiLevel()).toBe("free");
  });

  it("reads checkbox values", () => {
    expect(parseFlag("true")).toBe(true);
    expect(parseFlag(" FALSE ")).toBe(false);
    expect(parseFlag("${user_config.x}")).toBeUndefined();
    expect(parseFlag(undefined)).toBeUndefined();
  });
});

describe("AI features setting (JRADB_MCP_AI)", () => {
  it("reads the level, with free as the default and for unknown values", () => {
    expect(parseAiLevel(undefined)).toBe("free");
    expect(parseAiLevel("")).toBe("free");
    expect(parseAiLevel("OFF")).toBe("off");
    expect(parseAiLevel("créditos")).toBe("credits");
    expect(parseAiLevel("credits")).toBe("credits");
    expect(parseAiLevel("banana")).toBe("free");
    process.env.JRADB_MCP_AI = "banana";
    expect(aiStatus().unknownValue).toBe(true);
  });

  it("registers only the AI tools the level allows", () => {
    expect(aiNames(build("off").catalog)).toEqual([]);
    expect(aiNames(build(undefined).catalog)).toEqual(["ps_content_aware_fill", "ps_sky_replacement"]);
    expect(aiNames(build("free").catalog)).toEqual(["ps_content_aware_fill", "ps_sky_replacement"]);
    expect(aiNames(build("credits").catalog)).toEqual(["ps_content_aware_fill", "ps_generative", "ps_sky_replacement"]);
    // other tools are not affected
    expect(build("off").catalog.names()).toContain("ps_recipe_background_blur_clean");
    expect(isToolAllowedByAi("ps_create_layer", "off")).toBe(true);
  });

  it("every AI tool the code registers is listed in AI_TOOLS with its cost", () => {
    const { catalog } = build("credits");
    expect(aiNames(catalog)).toEqual(Object.keys(AI_TOOLS).sort());
    expect(AI_TOOLS.ps_generative).toBe("credits");
  });

  it("ps_generative needs the person's consent before anything reaches Photoshop", async () => {
    const { catalog, calls } = build("credits");
    const handler = catalog.get("ps_generative")!.handler;
    const refused = parse(await handler({ operation: "fill", prompt: "ceu azul" }));
    expect(refused.error?.code).toBe("CONSENT_REQUIRED");
    expect(calls).toHaveLength(0);
    await handler({ operation: "fill", prompt: "ceu azul", confirmCredits: true });
    expect(calls.map((c) => c.action)).toEqual(["ps.ai.generative"]);
  });

  it("the Remove tool path of ps_recipe_background_blur_clean obeys the setting", async () => {
    const free = build("free");
    const res = parse(await free.catalog.get("ps_recipe_background_blur_clean")!.handler({ layerName: "Foto", method: "remove", allowGenerativeCredits: true }));
    expect(res.error?.code).toBe("AI_CREDITS_DISABLED");
    expect(free.calls).toHaveLength(0);
    await free.catalog.get("ps_recipe_background_blur_clean")!.handler({ layerName: "Foto", method: "contentAware" });
    expect(free.calls.map((c) => c.action)).toEqual(["ps.recipe.backgroundBlurClean"]);
    const credits = build("credits");
    await credits.catalog.get("ps_recipe_background_blur_clean")!.handler({ layerName: "Foto", method: "remove", allowGenerativeCredits: true });
    expect(credits.calls).toHaveLength(1);
  });

  it("free tools send their action to Photoshop", async () => {
    const { catalog, calls } = build("free");
    await catalog.get("ps_content_aware_fill")!.handler({ bounds: { x: 1, y: 2, width: 3, height: 4 } });
    await catalog.get("ps_sky_replacement")!.handler({ skyFile: "C:/ceu.jpg" });
    expect(calls.map((c) => c.action)).toEqual(["ps.ai.contentAwareFill", "ps.ai.skyReplacement"]);
  });

  it("the Photoshop handlers implement the three actions", () => {
    const jsx = fs.readFileSync(path.join(__dirname, "../../src/extendscript/ps-handlers.jsx"), "utf8");
    for (const a of ["ps.ai.contentAwareFill", "ps.ai.skyReplacement", "ps.ai.generative"]) expect(jsx).toContain(`action === "${a}"`);
    expect(jsx).toMatch(/ps\.ai\.generative[\s\S]{0,300}confirmCredits !== true/);
  });
});
