import { describe, it, expect } from "vitest";
import { listSkills, resolveSkillsRoot, SKILL_CARD_KEYS, findSkills } from "../../src/tools/shared/skills.js";

const root = resolveSkillsRoot();
const skills = listSkills(root);
const names = new Set(skills.map((s) => s.name));

describe("skill cards (ficha de cada skill)", () => {
  it("every skill has a complete card", () => {
    const missing: string[] = [];
    for (const s of skills) {
      if (!s.card) {
        missing.push(`${s.name}: no card`);
        continue;
      }
      for (const k of SKILL_CARD_KEYS) {
        const v = s.card[k];
        if (Array.isArray(v) ? v.length === 0 : !v) missing.push(`${s.name}: ${k}`);
      }
      if (!/obrigat[oó]rio/i.test(s.card.fornecer)) missing.push(`${s.name}: fornecer needs an 'obrigatório' part`);
    }
    expect(missing).toEqual([]);
  });

  it("descriptions say when to use the skill", () => {
    const bad = skills.filter((s) => !/\bUse\b|\bQuando\b|\bCarregue\b/i.test(s.description) && s.area !== "app").map((s) => s.name);
    expect(bad).toEqual([]);
  });

  it("neighbours and next steps point to skills or tools that exist", () => {
    const bad: string[] = [];
    for (const s of skills) {
      for (const field of [s.card?.vizinhas ?? "", s.card?.depois ?? ""]) {
        for (const part of field.split(";")) {
          const ref = part.trim().split(/[\s(]/)[0];
          if (!ref) continue;
          if (!names.has(ref) && !/^(ps|ai|id|ae|pr|lr|jradb|media)_[a-z_]+$/.test(ref)) bad.push(`${s.name} -> ${ref}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it("the card's example requests help the search", () => {
    expect(findSkills(root, "cria as capas dos destaques", 3)[0].name).toBe("social-stories-capas");
    expect(findSkills(root, "faz o cardápio do restaurante", 3).map((m) => m.name)).toContain("print-catalogo");
  });
});
