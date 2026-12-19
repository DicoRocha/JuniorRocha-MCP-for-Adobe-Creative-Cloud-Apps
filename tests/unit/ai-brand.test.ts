import { describe, it, expect } from "vitest";
import { contrastRatio, wcag, colorRamp, summarizeTokens, tokensAs, spellingVariants, isoMatrix, niceMax, PLACEHOLDER_PATTERNS } from "../../src/tools/illustrator/brand.js";

describe("contrast", () => {
  it("matches the WCAG reference values", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBe(21);
    expect(contrastRatio("#777777", "#FFFFFF")).toBeCloseTo(4.48, 1);
    expect(wcag(4.48, false).AA).toBe(false);
    expect(wcag(4.48, true).AA).toBe(true);
  });
});

describe("colour ramp", () => {
  it("goes from light to dark and keeps the brand colour", () => {
    const r = colorRamp("#1D4ED8");
    expect(r.map((x) => x.name)).toEqual(["50", "100", "200", "300", "400", "500", "600", "700", "800", "900"]);
    expect(r.some((x) => x.hex === "#1D4ED8")).toBe(true);
    expect(contrastRatio(r[0].hex, "#FFFFFF")).toBeLessThan(1.3);
    expect(contrastRatio(r[9].hex, "#FFFFFF")).toBeGreaterThan(9);
  });
});

describe("tokens", () => {
  const raw = {
    colors: [
      { hex: "#F7F4EE", role: "fill", uses: 3, weight: 900000 },
      { hex: "#F8F4EE", role: "fill", uses: 1, weight: 100 },
      { hex: "#B3261E", role: "fill", uses: 4, weight: 20000 },
      { hex: "#161616", role: "text", uses: 20, weight: 5000 },
      { hex: "#4A4A4A", role: "text", uses: 8, weight: 1000 }
    ],
    fonts: [
      { postScriptName: "Georgia", family: "Georgia", style: "Regular", chars: 900, sizes: [10, 12] },
      { postScriptName: "Georgia-Bold", family: "Georgia", style: "Bold", chars: 40, sizes: [48] }
    ],
    fontSizes: [{ size: 10, chars: 500 }, { size: 12, chars: 400 }, { size: 48, chars: 40 }],
    swatches: [{ name: "Vermelho Marca", hex: "#B3261E", cmyk: null, spot: false }],
    artboards: [{ name: "A4", width: 595, height: 842 }]
  };

  it("merges near colours and guesses the kit roles", () => {
    const t = summarizeTokens(raw);
    expect(t.colors.filter((c) => c.hex.startsWith("#F")).length).toBe(1);
    expect(t.roles).toMatchObject({ fundo: "#F7F4EE", texto: "#161616", destaque: "#B3261E", textoSecundario: "#4A4A4A" });
    expect(t.typeRoles).toMatchObject({ titulo: "Georgia-Bold", corpo: "Georgia" });
    expect(t.typeScale).toEqual([10, 12, 48]);
  });

  it("writes CSS, Tailwind and a brand kit", () => {
    const t = summarizeTokens(raw);
    expect(tokensAs(t, "css")).toContain("--destaque: #B3261E;");
    expect(tokensAs(t, "css")).toContain("--vermelho-marca: #B3261E;");
    expect(tokensAs(t, "tailwind")).toContain('"fontFamily"');
    const kit = JSON.parse(tokensAs(t, "kit"));
    expect(kit.cores.find((c: { uso: string }) => c.uso === "texto-secundario").hex).toBe("#4A4A4A");
    expect(kit.tipos.titulo.postscript).toBe("Georgia-Bold");
  });
});

describe("text checks", () => {
  it("flags spelling variants but not plain case changes", () => {
    const v = spellingVariants({ "e-mail": 2, email: 1, Café: 1, cafe: 2, Marca: 3, marca: 5 });
    expect(v.map((g) => g.forms.sort().join("/")).sort()).toEqual(["Café/cafe", "e-mail/email"]);
  });
  it("placeholder patterns are valid regular expressions", () => {
    for (const p of PLACEHOLDER_PATTERNS) expect(() => new RegExp(p, "i")).not.toThrow();
    expect(PLACEHOLDER_PATTERNS.some((p) => new RegExp(p, "i").test("Título aqui"))).toBe(true);
  });
});

describe("isometric and chart helpers", () => {
  it("face matrices keep orientation (positive determinant)", () => {
    for (const f of ["top", "left", "right"] as const) {
      const [a, b, c, d] = isoMatrix(f);
      expect(a * d - b * c).toBeGreaterThan(0);
    }
  });
  it("nice axis maximum", () => {
    expect(niceMax(87)).toBe(100);
    expect(niceMax(1234)).toBe(1500);
    expect(niceMax(0)).toBe(1);
  });
});
