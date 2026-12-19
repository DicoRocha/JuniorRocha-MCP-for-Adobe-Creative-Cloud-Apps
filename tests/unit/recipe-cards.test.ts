import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createAdobeMcpServer } from "../../src/server.js";
import { ALL_ADOBE_APPS } from "../../src/core/types.js";

interface RecipeCard {
  tool: string;
  app: string;
  nome: string;
  entrega: string;
  pecas: string;
  look: Record<string, unknown>;
  motion?: Record<string, unknown>;
  entradas: { obrigatorio: string[]; opcional: string[] };
  evitar: string[];
  revisao: { ferramenta: string; confere: string };
}

const RECIPE_TOOL = /_recipe_|^ae_create_(lower_third|title_card|counter|logo_reveal|transition)$|^pr_assemble_reel$/;

function loadCards(): RecipeCard[] {
  const raw = JSON.parse(readFileSync(join(process.cwd(), "skills", "_shared", "receitas.json"), "utf8"));
  expect(raw.versao).toBe(1);
  return raw.receitas as RecipeCard[];
}

async function toolNames(): Promise<Set<string>> {
  process.env.JRADB_MCP_AI = "credits";
  const runtime = createAdobeMcpServer({ enabledApps: ALL_ADOBE_APPS, wsPort: 0, enableOsFallback: false });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "recipe-cards-test", version: "1.0.0" });
  await Promise.all([runtime.server.connect(serverTransport), client.connect(clientTransport)]);
  try {
    return new Set((await client.listTools()).tools.map((t) => t.name));
  } finally {
    delete process.env.JRADB_MCP_AI;
    await client.close();
  }
}

describe("recipe cards (skills/_shared/receitas.json)", () => {
  it("every recipe tool has exactly one card and every card names a real tool", async () => {
    const names = await toolNames();
    const cards = loadCards();
    const recipeTools = [...names].filter((n) => RECIPE_TOOL.test(n)).sort();
    for (const t of recipeTools) {
      expect(cards.filter((c) => c.tool === t).length, `card for ${t}`).toBe(1);
    }
    for (const c of cards) expect(names.has(c.tool), `${c.tool} is not registered`).toBe(true);
  });

  it("each card is complete and its review tool exists", async () => {
    const names = await toolNames();
    for (const c of loadCards()) {
      expect(c.nome && c.entrega && c.pecas && c.app, c.tool).toBeTruthy();
      expect(Object.keys(c.look).length, `${c.tool} look`).toBeGreaterThan(0);
      expect(c.entradas.obrigatorio.length, `${c.tool} entradas`).toBeGreaterThan(0);
      expect(Array.isArray(c.entradas.opcional), c.tool).toBe(true);
      expect(c.evitar.length, `${c.tool} evitar`).toBeGreaterThan(0);
      expect(names.has(c.revisao.ferramenta), `${c.tool} revisao ${c.revisao.ferramenta}`).toBe(true);
      expect(c.revisao.confere.length, c.tool).toBeGreaterThan(10);
      if (c.app === "after-effects") expect(c.motion, `${c.tool} motion`).toBeTruthy();
    }
  });
});

describe("recipe cards in jradb_find_skills", () => {
  it("a request in plain words brings the matching recipe", async () => {
    const { findRecipeCards, resolveSkillsRoot } = await import("../../src/tools/shared/skills.js");
    const root = resolveSkillsRoot();
    expect(findRecipeCards(root, "faz uma revelação de logo animada").map((r) => r.tool)).toContain("ae_create_logo_reveal");
    expect(findRecipeCards(root, "oi")).toEqual([]);
  });
});
