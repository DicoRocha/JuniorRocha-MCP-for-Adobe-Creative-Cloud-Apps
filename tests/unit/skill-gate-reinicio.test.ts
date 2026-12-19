import { afterEach, beforeEach, describe, expect, it } from "vitest";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

/** 17/12/2026: after the server restarted mid-job, every tool answered SKILLS_REQUIRED again. */
describe("skill gate survives a server restart of the same client", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "jr-gate-"));
  beforeEach(() => {
    process.env.JRADB_MCP_SKILL_STATE_DIR = dir;
    process.env.JRADB_MCP_SKILLS_GATE = "strict";
  });
  afterEach(() => {
    delete process.env.JRADB_MCP_SKILL_STATE_DIR;
    process.env.JRADB_MCP_SKILLS_GATE = "off";
  });

  async function freshProcess() {
    const { vi } = await import("vitest");
    vi.resetModules();
    return import("../../src/core/skill-gate.js");
  }

  it("a restarted server of the same client resumes the approved request", async () => {
    let gate = await freshProcess();
    gate.setSkillGateClient("claude-ai");
    const t0 = 1_800_000_000_000;
    gate.markSkillsConsulted({ skill: "motion-after-effects" }, t0);
    gate.markSkillsConsulted({ skill: "app-after-effects" }, t0 + 1000);
    expect(gate.checkSkillGate("ae_create_composition", t0 + 2000)).toBeNull();

    gate = await freshProcess(); // server restarted
    gate.setSkillGateClient("claude-ai");
    expect(gate.checkSkillGate("ae_create_composition", t0 + 10 * 60000)).toBeNull();
  });

  it("another client does not inherit it, and after the idle window the message names the skills to reload", async () => {
    let gate = await freshProcess();
    gate.setSkillGateClient("codex");
    const t0 = 1_800_000_000_000;
    expect(gate.checkSkillGate("ae_create_composition", t0)).not.toBeNull();

    gate = await freshProcess();
    gate.setSkillGateClient("claude-ai");
    const err = gate.checkSkillGate("ae_create_composition", t0 + 3 * 60 * 60000) as Error & { code: string };
    expect(err.code).toBe("SKILLS_REQUIRED");
    expect(err.message).toContain("motion-after-effects, app-after-effects");
  });
});
