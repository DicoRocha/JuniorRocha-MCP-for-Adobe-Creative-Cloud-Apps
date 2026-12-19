import { describe, it, expect } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createAdobeMcpServer } from "../../src/server.js";
import { ALL_ADOBE_APPS } from "../../src/core/types.js";
import { ADDITIVE, DESTRUCTIVE, READ_ONLY, annotationsFor } from "../../src/core/tool-annotations.js";

async function listAllTools() {
  process.env.JRADB_MCP_AI = "credits";
  const runtime = createAdobeMcpServer({ enabledApps: ALL_ADOBE_APPS, wsPort: 0, enableOsFallback: false });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "annotations-test", version: "1.0.0" });
  await Promise.all([runtime.server.connect(serverTransport), client.connect(clientTransport)]);
  try {
    return (await client.listTools()).tools;
  } finally {
    delete process.env.JRADB_MCP_AI;
    await client.close();
  }
}

describe("MCP tool annotations", () => {
  it("every registered tool carries all four annotations", async () => {
    const tools = await listAllTools();
    const missing = tools.filter((t) => !t.annotations || typeof t.annotations.readOnlyHint !== "boolean").map((t) => t.name);
    // a new tool must be added to READ_ONLY, DESTRUCTIVE or ADDITIVE in src/core/tool-annotations.ts
    expect(missing).toEqual([]);
    for (const t of tools) {
      expect(t.annotations).toEqual(annotationsFor(t.name));
    }
  });

  it("each tool is in exactly one group and every listed name exists", async () => {
    const names = new Set((await listAllTools()).map((t) => t.name));
    const groups = [READ_ONLY, DESTRUCTIVE, ADDITIVE];
    for (const g of groups) for (const n of g) expect(names.has(n), `${n} is listed but not registered`).toBe(true);
    for (const n of names) expect(groups.filter((g) => g.has(n)).length, n).toBe(1);
  });

  it("escape hatches, saves and credit-spending tools are destructive; reads are not", () => {
    for (const n of ["ps_execute_extendscript", "jradb_code", "ps_save_document", "ps_generative", "lr_execute_lua"]) {
      expect(annotationsFor(n)?.destructiveHint, n).toBe(true);
    }
    for (const n of ["ps_get_layer_tree", "ae_audit_motion", "jradb_find_skills"]) {
      expect(annotationsFor(n)).toMatchObject({ readOnlyHint: true, destructiveHint: false, idempotentHint: true });
    }
    expect(annotationsFor("media_download_url")?.openWorldHint).toBe(true);
    expect(annotationsFor("ps_create_layer")?.openWorldHint).toBe(false);
  });
});
