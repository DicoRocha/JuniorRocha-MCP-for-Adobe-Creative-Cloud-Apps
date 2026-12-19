import { describe, expect, it } from "vitest";
import { titleStatesConclusion, topicOnlyTitles } from "../../src/core/slide-titles.js";

describe("slide titles state the conclusion", () => {
  it("flags topic labels", () => {
    for (const t of ["Resultados", "Agenda", "Visão geral do mercado", "Próximos passos", "Equipe"]) expect(titleStatesConclusion(t), t).toBe(false);
  });
  it("accepts statements", () => {
    for (const t of ["As vendas cresceram 18% no trimestre", "O cliente decide no celular, não no site", "3 de cada 4 alunos terminam o curso"])
      expect(titleStatesConclusion(t), t).toBe(true);
  });
  it("skips cover, section and closing slides", () => {
    const r = topicOnlyTitles([{ type: "capa", title: "Plano 2027" }, { type: "afirmacao", title: "Resultados" }, { type: "fim", title: "Obrigado" }]);
    expect(r).toEqual([{ slide: 2, title: "Resultados" }]);
  });
});
