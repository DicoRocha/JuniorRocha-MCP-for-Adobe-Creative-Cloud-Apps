/**
 * Claude Desktop extension manifest (.mcpb, manifest_version 0.3) for the Junior Rocha MCP: one-click install with
 * settings as checkboxes (apps, AI without and with credits, all tools) plus the Hub port.
 */
export interface McpbInput {
  version: string;
  tools: Array<{ name: string; description: string }>;
}

/** One checkbox per app in the extension settings; src/index.ts reads the same variables. */
export const APP_SETTINGS: ReadonlyArray<{ key: string; env: string; title: string }> = [
  { key: "app_photoshop", env: "JRADB_MCP_APP_PHOTOSHOP", title: "Photoshop" },
  { key: "app_illustrator", env: "JRADB_MCP_APP_ILLUSTRATOR", title: "Illustrator" },
  { key: "app_indesign", env: "JRADB_MCP_APP_INDESIGN", title: "InDesign" },
  { key: "app_lightroom", env: "JRADB_MCP_APP_LIGHTROOM", title: "Lightroom Classic" },
  { key: "app_after_effects", env: "JRADB_MCP_APP_AFTER_EFFECTS", title: "After Effects" },
  { key: "app_premiere", env: "JRADB_MCP_APP_PREMIERE", title: "Premiere Pro" }
];

export function buildMcpbManifest(input: McpbInput): Record<string, unknown> {
  return {
    manifest_version: "0.3",
    name: "jr-adb-mcp-bridge",
    display_name: "JuniorRocha MCP for Adobe Creative Cloud",
    version: input.version,
    description: "Photoshop, Illustrator, InDesign, Lightroom Classic, After Effects and Premiere Pro on this computer, with recipes, audits and agency skills.",
    long_description:
      "Local MCP server that drives Photoshop, Illustrator, InDesign, Lightroom Classic, After Effects and Premiere Pro through small bridges loaded by each app, with typed tools, one-call recipes (social set, product shot, out-of-bounds portrait, flyer, catalogue, manual, logo package, reels, transitions), audits, brand templates, a campaign runner and 87 workflow skills loaded on demand. After installing this extension, run SETUP once and install the three .ccx plug-ins so the apps connect. Independent project, not affiliated with or endorsed by Adobe.",
    author: { name: "Junior Rocha" },
    license: "MIT",
    server: {
      type: "node",
      entry_point: "dist/index.js",
      mcp_config: {
        command: "node",
        args: ["${__dirname}/dist/index.js", "--port", "${user_config.port}"],
        env: {
          JRADB_MCP_ALL_TOOLS: "${user_config.all_tools}",
          JRADB_MCP_AI_LOCAL: "${user_config.ai_local}",
          JRADB_MCP_AI_CREDITS: "${user_config.ai_credits}",
          ...Object.fromEntries(APP_SETTINGS.map((a) => [a.env, `\${user_config.${a.key}}`]))
        }
      }
    },
    // Checkboxes only (MCPB 0.3 has no drop-down list): each one says on its own what it turns on.
    user_config: {
      ...Object.fromEntries(
        APP_SETTINGS.map((a) => [
          a.key,
          { type: "boolean", title: `App: ${a.title}`, description: `Ferramentas do ${a.title}. Desmarque para esconder as ferramentas de um app que você não usa.`, default: true, required: false }
        ])
      ),
      ai_local: {
        type: "boolean",
        title: "IA da Adobe sem créditos",
        description: "Preenchimento com reconhecimento de conteúdo e Substituição do céu: rodam neste computador e não gastam créditos.",
        default: true,
        required: false
      },
      ai_credits: {
        type: "boolean",
        title: "IA que gasta créditos (Firefly)",
        description:
          "Preenchimento generativo, Remover, Expandir e Gerar imagem. Gastam seus créditos generativos da Adobe e o assistente pede sua confirmação antes de cada uso. Marcada, inclui também a IA sem créditos.",
        default: false,
        required: false
      },
      all_tools: {
        type: "boolean",
        title: "Mostrar todas as ferramentas",
        description: "Desmarcado (recomendado): o assistente vê 8 ferramentas e chama as outras pelo jradb_code, com uma lista ~60x menor. Marcado: todas aparecem.",
        default: false,
        required: false
      },
      port: { type: "number", title: "Porta do Hub", description: "Porta em que os painéis dos apps se conectam (os painéis usam 31001).", default: 31001, min: 1024, max: 65535, required: false }
    },
    tools: input.tools.map((t) => ({ name: t.name, description: t.description.split(/(?<=[.!?])\s/)[0].slice(0, 200) })),
    compatibility: { platforms: ["win32", "darwin"], runtimes: { node: ">=20.0.0" } },
    keywords: ["adobe", "photoshop", "illustrator", "indesign", "after effects", "premiere", "lightroom", "design", "video"]
  };
}
