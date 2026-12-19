import { describe, it, expect } from "vitest";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadStyleFamilies, resolveKit } from "../../src/core/brand-kit.js";

function lum(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const contrast = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

describe("style families (skills/_shared/estilos.json)", () => {
  const all = loadStyleFamilies();

  it("has 20 complete families with unique ids", () => {
    expect(all.length).toBe(20);
    expect(new Set(all.map((s) => s.id)).size).toBe(20);
    for (const s of all) {
      expect(s.id).toMatch(/^[a-z0-9-]+$/);
      expect(s.nome && s.quando && s.palavras, s.id).toBeTruthy();
      for (const k of ["fundo", "superficie", "texto", "textoSecundario", "destaque"] as const) expect(s.cores[k], `${s.id}.${k}`).toMatch(/^#[0-9A-F]{6}$/);
      for (const k of ["titulo", "corpo", "rotulo"] as const) expect(s.fontes[k], `${s.id}.${k}`).toMatch(/^[A-Za-z0-9-]+$/);
      for (const k of ["espacamento", "forma", "motion", "foto"] as const) expect(Object.keys(s[k]).length, `${s.id}.${k}`).toBeGreaterThan(0);
      expect(s.evitar.length, s.id).toBeGreaterThan(0);
    }
  });

  it("every family reads: text 7:1, secondary 4.5:1, accent 3:1 on the background", () => {
    for (const s of all) {
      const c = s.cores;
      expect(contrast(c.texto, c.fundo), `${s.id} texto`).toBeGreaterThanOrEqual(7);
      expect(contrast(c.texto, c.superficie), `${s.id} texto/superficie`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(c.textoSecundario, c.fundo), `${s.id} textoSecundario`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(c.destaque, c.fundo), `${s.id} destaque`).toBeGreaterThanOrEqual(3);
    }
  });

  it("kitPath 'estilo:<id>' and a kit with \"estilo\" resolve through the family", () => {
    const suico = all.find((s) => s.id === "suico")!;
    const k1 = resolveKit({ kitPath: "estilo:suico" });
    expect(k1.colors).toEqual(suico.cores);
    expect(k1.fonts).toEqual(suico.fontes);
    expect(k1.source).toBe("estilo suico");

    const dir = mkdtempSync(join(tmpdir(), "kit-"));
    const file = join(dir, "kit-de-marca.json");
    writeFileSync(file, JSON.stringify({ cliente: "X", status: "proposta", estilo: "suico", cores: [{ nome: "Azul", hex: "#0044CC", uso: "destaque" }], tipos: {} }));
    const k2 = resolveKit({ kitPath: file });
    expect(k2.colors.destaque).toBe("#0044CC");
    expect(k2.colors.fundo).toBe(suico.cores.fundo);
    expect(k2.colors.superficie).toBe(suico.cores.superficie);
    expect(k2.fonts.titulo).toBe(suico.fontes.titulo);

    expect(() => resolveKit({ kitPath: "estilo:nao-existe" })).toThrow(/Available/);
  });

  it("the kit schema lists exactly these families", () => {
    const schema = JSON.parse(readFileSync(join(process.cwd(), "skills", "_shared", "kit-de-marca.schema.json"), "utf8"));
    expect(schema.properties.estilo.enum).toEqual(all.map((s) => s.id));
  });
});

describe("style families in jradb_find_skills", () => {
  it("a request that names a look brings the family", async () => {
    const { findStyleFamilies, resolveSkillsRoot } = await import("../../src/tools/shared/skills.js");
    const root = resolveSkillsRoot();
    expect(findStyleFamilies(root, "post com cara de revista preto e branco").map((s) => s.id)).toContain("revista-mono");
    expect(findStyleFamilies(root, "arte neon para uma balada").map((s) => s.id)).toContain("neon-noturno");
    expect(findStyleFamilies(root, "oi")).toEqual([]);
  });
});
