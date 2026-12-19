import { describe, it, expect } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createAdobeMcpServer } from "../../src/server.js";
import { ALL_ADOBE_APPS } from "../../src/core/types.js";
import { PROMPT_SHORTCUTS } from "../../src/core/prompt-shortcuts.js";
import { listSkills, loadRecipeCards, resolveSkillsRoot } from "../../src/tools/shared/skills.js";

async function connect() {
  const runtime = createAdobeMcpServer({ enabledApps: ALL_ADOBE_APPS, wsPort: 0, enableOsFallback: false });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "prompt-shortcuts-test", version: "1.0.0" });
  await Promise.all([runtime.server.connect(serverTransport), client.connect(clientTransport)]);
  return client;
}

describe("prompt shortcuts", () => {
  it("every shortcut names existing skills and recipe cards", () => {
    const root = resolveSkillsRoot();
    const skills = new Set(listSkills(root).map((s) => s.name));
    const cards = new Set(loadRecipeCards(root).map((c) => c.tool));
    for (const s of PROMPT_SHORTCUTS) {
      expect(s.name).toMatch(/^[a-z-]+$/);
      for (const k of s.skills) expect(skills.has(k), `${s.name}: skill ${k}`).toBe(true);
      for (const r of s.recipes) expect(cards.has(r), `${s.name}: card ${r}`).toBe(true);
      expect(s.ask.length).toBeGreaterThan(0);
    }
  });

  it("the server lists them and builds the text from the cards", async () => {
    const client = await connect();
    try {
      const names = (await client.listPrompts()).prompts.map((p) => p.name);
      for (const n of ["carrossel", "logo", "vinheta", "reels", "remover-fundo", "comece-aqui", "adobe-creative-workflow"]) expect(names).toContain(n);
      const r = await client.getPrompt({ name: "vinheta", arguments: { pedido: "abertura do canal", estilo: "neon-noturno" } });
      const text = (r.messages[0].content as { text: string }).text;
      expect(text).toContain("motion-logo-e-vinheta");
      expect(text).toContain("ae_create_logo_reveal");
      expect(text).toContain("estilo:neon-noturno");
      expect(text).toContain("abertura do canal");
      const start = await client.getPrompt({ name: "comece-aqui", arguments: {} });
      expect((start.messages[0].content as { text: string }).text).toContain("jradb_explore");
      const bare = await client.getPrompt({ name: "reels", arguments: {} });
      expect((bare.messages[0].content as { text: string }).text).toContain("pr_assemble_reel");
    } finally {
      await client.close();
    }
  });
});
