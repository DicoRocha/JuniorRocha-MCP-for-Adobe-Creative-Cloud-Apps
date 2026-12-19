/**
 * AI features setting: two checkboxes in the Claude Desktop extension settings (JRADB_MCP_AI_LOCAL, JRADB_MCP_AI_CREDITS),
 * or JRADB_MCP_AI = off | free | credits, which wins when set.
 *
 *   off      no AI tool is registered (the person's choice: nothing that runs Adobe's AI features)
 *   free     (default) only AI that runs on this computer and spends no generative credits
 *            (Content-Aware Fill, Sky Replacement)
 *   credits  also the Firefly features that spend the person's Adobe generative credits
 *            (Generative Fill / Remove / Expand / Generate). Each call still needs confirmCredits: true,
 *            sent only after the person agreed to that spend.
 *
 * A tool that the setting forbids is not registered at all: it is not in the tool list, jradb_code and
 * jradb_batch cannot reach it, and it costs no context. Select Subject / Select Sky / Remove Background inside
 * ps_selection_and_masks are plain selection commands and stay available at every level.
 */
export type AiLevel = "off" | "free" | "credits";
export type AiCost = "free" | "credits";

export const AI_LEVELS: readonly AiLevel[] = ["off", "free", "credits"];
export const DEFAULT_AI_LEVEL: AiLevel = "free";

/** Every AI tool and what it costs. A new AI tool must be listed here (tests/unit/ia-config.test.ts checks it). */
export const AI_TOOLS: Readonly<Record<string, AiCost>> = {
  ps_content_aware_fill: "free",
  ps_sky_replacement: "free",
  ps_generative: "credits"
};

const ALIASES: Record<string, AiLevel> = {
  off: "off",
  none: "off",
  no: "off",
  false: "off",
  "0": "off",
  desligado: "off",
  free: "free",
  local: "free",
  gratis: "free",
  "grátis": "free",
  credits: "credits",
  credit: "credits",
  all: "credits",
  creditos: "credits",
  "créditos": "credits",
  on: "credits"
};

/** The level from a raw setting; empty or unknown values fall back to the default (free). */
export function parseAiLevel(raw: string | undefined | null): AiLevel {
  const key = String(raw ?? "").trim().toLowerCase();
  return ALIASES[key] ?? DEFAULT_AI_LEVEL;
}

/** True when the raw value is not one the setting understands (reported in jradb_get_status). */
export function isUnknownAiLevel(raw: string | undefined | null): boolean {
  const key = String(raw ?? "").trim().toLowerCase();
  return key !== "" && !(key in ALIASES);
}

/**
 * A checkbox value from the extension settings ("true"/"false"), or undefined when it was not set (an unset
 * setting can also arrive as the literal "${user_config.x}" placeholder).
 */
export function parseFlag(raw: string | undefined | null): boolean | undefined {
  const key = String(raw ?? "").trim().toLowerCase();
  if (["true", "1", "yes", "sim", "on"].includes(key)) return true;
  if (["false", "0", "no", "nao", "não", "off"].includes(key)) return false;
  return undefined;
}

/**
 * The level in force. JRADB_MCP_AI (command line, older extension settings, tests) wins when it is set; otherwise
 * the two extension checkboxes decide: JRADB_MCP_AI_CREDITS ("IA que gasta créditos", default off) gives
 * credits, JRADB_MCP_AI_LOCAL ("IA da Adobe sem créditos", default on) unchecked gives off.
 */
export function currentAiLevel(): AiLevel {
  const raw = process.env.JRADB_MCP_AI;
  if (raw !== undefined && String(raw).trim() !== "" && !String(raw).includes("${")) return parseAiLevel(raw);
  if (parseFlag(process.env.JRADB_MCP_AI_CREDITS) === true) return "credits";
  if (parseFlag(process.env.JRADB_MCP_AI_LOCAL) === false) return "off";
  return DEFAULT_AI_LEVEL;
}

/** Whether a tool may be registered at this level (tools that are not AI tools always may). */
export function isToolAllowedByAi(name: string, level: AiLevel = currentAiLevel()): boolean {
  const cost = AI_TOOLS[name];
  if (!cost) return true;
  if (level === "off") return false;
  if (cost === "credits") return level === "credits";
  return true;
}

export function creditsAllowed(level: AiLevel = currentAiLevel()): boolean {
  return level === "credits";
}

/** Structured error the tools return when a credit-spending path is blocked by the setting. */
export function creditsDisabledError(feature: string): Error & { code: string } {
  const err = new Error(
    `${feature} spends Adobe generative credits, and this MCP is set to AI features = '${currentAiLevel()}'. ` +
      "Tell the person; they can tick 'IA que gasta créditos' in the extension settings (Claude Desktop > Settings > Extensions > " +
      "JuniorRocha MCP) or set JRADB_MCP_AI=credits, then restart the MCP. Free alternative: ps_content_aware_fill."
  ) as Error & { code: string };
  err.code = "AI_CREDITS_DISABLED";
  return err;
}

/** Summary for jradb_get_status. */
export function aiStatus(): { level: AiLevel; raw: string | null; unknownValue: boolean; tools: Record<string, boolean> } {
  const env = process.env.JRADB_MCP_AI;
  const raw = env !== undefined && !String(env).includes("${") ? env : null;
  const level = currentAiLevel();
  const tools: Record<string, boolean> = {};
  for (const name of Object.keys(AI_TOOLS)) tools[name] = isToolAllowedByAi(name, level);
  return { level, raw, unknownValue: isUnknownAiLevel(raw), tools };
}
