import { describe, expect, it } from "vitest";
import { detectMaterials, exploreAfter, exploreQuestion, startHere } from "../../src/tools/shared/explore.js";
import { listSkills } from "../../src/tools/shared/skills.js";

const root = "skills";

describe("jradb_explore", () => {
  it("finds the material in the question", () => {
    expect(detectMaterials("o que dá para fazer com um vídeo de depoimento?")).toContain("video");
    expect(detectMaterials("tenho um modelo 3D do perfume")).toContain("modelo3d");
    expect(detectMaterials("fotos do produto")).toContain("fotos");
  });

  it("answers with 3 to 5 suggestions that carry a ready request", () => {
    const r = exploreQuestion(root, "o que dá para fazer com um vídeo de depoimento?", 4);
    expect(r.sugestoes.length).toBeGreaterThanOrEqual(3);
    expect(r.sugestoes.length).toBeLessThanOrEqual(5);
    for (const s of r.sugestoes) {
      expect(s.pedido.length, s.via).toBeGreaterThan(5);
      expect(s.entrega.length, s.via).toBeGreaterThan(5);
    }
    expect(r.sugestoes.map((s) => s.via).join(" ")).toMatch(/video-/);
  });

  it("starts with one question and a real skill for every material", () => {
    const names = new Set(listSkills(root).map((s) => s.name));
    const r = startHere(root);
    expect(r.pergunta.endsWith("?")).toBe(true);
    expect(r.proximosPassos).toHaveLength(2);
    for (const c of r.caminhos) {
      expect(c.caminho, c.material).not.toBeNull();
      expect(names.has(c.caminho!.via.replace(/^skill /, "")), c.material).toBe(true);
    }
  });

  it("suggests what comes after a delivery", () => {
    const r = exploreAfter(root, "video-reels");
    expect(r.origem).toBe("video-reels");
    expect(r.sugestoes.map((s) => s.via)).toContain("skill video-legendas-e-som");
  });
});
