import { describe, expect, it } from "vitest";
import { fitValues, wrapText, mergeBilingual, normalizeWords, placeGraphic, planGraphics, sentences, templatePath, type PlanWord } from "../../src/tools/premiere/graphics.js";

/** Words with 0.35 s each, a pause of 0.8 s between sentences. */
function speak(text: string): PlanWord[] {
  const out: PlanWord[] = [];
  let t = 0;
  for (const s of text.split("|")) {
    for (const w of s.trim().split(/\s+/)) {
      out.push({ word: w, start: Math.round(t * 100) / 100, end: Math.round((t + 0.3) * 100) / 100 });
      t += 0.35;
    }
    t += 0.8;
  }
  return out;
}

const SCRIPT = speak(
  "Oi, meu nome é Ana Souza e eu cuido de lojas online. |" +
    "No ano passado as vendas subiram 30% com uma mudança simples. |" +
    "Tem três dicas que eu quero te passar hoje. |" +
    "Primeiro, foto com fundo limpo. |" +
    "Segundo, título curto e direto. |" +
    "Terceiro, preço visível na capa. |" +
    "E aí, você prefere vídeo ou carrossel? |" +
    "Na minha opinião o carrossel ainda vende mais para loja pequena. |" +
    "Se isso te ajudou, segue o perfil e comenta qual dica você vai testar."
);

describe("pr_plan_graphics planner", () => {
  it("splits sentences by punctuation and pauses", () => {
    expect(sentences(SCRIPT).length).toBe(9);
  });

  it("finds a name, a number, a list, a choice, an opinion and a call to action", () => {
    const { items, skipped } = planGraphics(SCRIPT, { orientation: "horizontal", captions: "bottom", face: "center", minGap: 0 });
    const types = items.map((i) => i.type);
    expect(types).toContain("name");
    expect(types).toContain("counter");
    expect(types).toContain("list");
    expect(types).toContain("cta");
    const name = items.find((i) => i.type === "name")!;
    expect(name.values.Nome).toBe("Ana Souza");
    const counter = items.find((i) => i.type === "counter")!;
    expect(counter.values.Valor).toBe("30%");
    const list = items.find((i) => i.type === "list")!;
    expect(list.values["Item 1"]).toMatch(/^foto com fundo/i);
    expect(list.values["Item 3"]).toMatch(/^preço visível/i);
    const cta = items.find((i) => i.type === "cta")!;
    expect(cta.values.Chamada.toLowerCase()).toContain("segue o perfil");
    expect(Array.isArray(skipped)).toBe(true);
  });

  it("keeps graphics apart and never overlapping", () => {
    const { items } = planGraphics(SCRIPT, { orientation: "horizontal", captions: "bottom", face: "center" });
    for (let i = 1; i < items.length; i++) expect(items[i].start).toBeGreaterThanOrEqual(items[i - 1].end + 5 - 1e-9);
  });

  it("vertical spacing is tighter than horizontal", () => {
    const h = planGraphics(SCRIPT, { orientation: "horizontal", captions: "bottom", face: "center" }).items.length;
    const v = planGraphics(SCRIPT, { orientation: "vertical", captions: "bottom", face: "center" }).items.length;
    expect(v).toBeGreaterThanOrEqual(h);
  });

  it("finds a choice when it has room", () => {
    const { items } = planGraphics(SCRIPT, { orientation: "vertical", captions: "bottom", face: "center", types: ["choice"] });
    expect(items[0].values).toEqual({ "Opcao A": "vídeo", "Opcao B": "carrossel" });
    expect(items[0].zone).toBe("full");
  });

  // Found with Junior's own videos (18/12/2026): product names read as people, "ou" inside a sentence read as a choice,
  // and the self-introduction was dropped for being 2.7 s before the call to action.
  it("real speech: no product as a person, no false choice, intro with role, the whole call to action", () => {
    const real = speak(
      "Estou aqui no Photoshop Beta que um cliente meu mandou com vários textos. |" +
        "Ou seja, eu agora posso editar todo esse texto. |" +
        "Eu preciso refazer ou melhorar esse tipo de trabalho. |" +
        "Eu sou Júnior Rocha, Adobe Expert e espero que você tenha gostado. |" +
        "Esse recurso já está na versão nova. |" +
        "Curte, compartilha, salva!"
    );
    const { items } = planGraphics(real, { orientation: "vertical", captions: "bottom", face: "center" });
    expect(items.map((i) => i.type)).toEqual(["name", "cta"]);
    expect(items[0].values).toEqual({ Nome: "Júnior Rocha", Funcao: "Adobe Expert" });
    expect(items[1].values.Chamada).toBe("Curte, compartilha, salva");
    expect(items[1].start - items[0].end).toBeGreaterThanOrEqual(3 - 1e-9);
  });

  it("places graphics clear of the captions and the face", () => {
    const v = { orientation: "vertical" as const, captions: "bottom" as const, face: "center" as const };
    expect(placeGraphic("name", v).y).toBeLessThan(70);
    expect(placeGraphic("counter", v).y).toBeLessThan(25);
    const h = placeGraphic("counter", { orientation: "horizontal", captions: "bottom", face: "right" });
    expect(h.x).toBeLessThan(50);
  });

  it("reads Premiere and media_transcribe word lists", () => {
    expect(normalizeWords({ wordTimes: [{ text: "Oi", start: 1, duration: 0.2 }] })).toEqual([{ word: "Oi", start: 1, end: 1.2 }]);
    expect(normalizeWords({ words: [{ word: "Oi", start: 1, end: 1.3 }] })[0].end).toBe(1.3);
  });

  it("names the template files by type and orientation", () => {
    expect(templatePath("counter", "vertical", "/t")).toMatch(/Grafico MCP Contador Vertical\.mogrt$/);
  });

  it("merges bilingual captions on a second line", () => {
    const m = mergeBilingual([{ start: 0, end: 2, text: "Olá" }], [{ start: 0.1, end: 1.9, text: "Hello" }, { start: 2, end: 4, text: "x" }]);
    expect(m[0].text).toBe("Olá\rHello");
  });

  it("wraps long values for the templates", () => {
    expect(wrapText("O segredo é constância e não sorte nenhuma", 20)).toBe("O segredo é\rconstância e não\rsorte nenhuma");
    expect(fitValues("list", { Titulo: "x", "Item 1": "a", "Item 2": "" }, "horizontal")["Item 2"]).toBe(" ");
  });
});
