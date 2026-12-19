import { describe, it, expect } from "vitest";
import { groupWords, stripWordPunctuation } from "../../src/media/word-blocks";

const w = (word: string, start: number, display?: string) => ({ word, start, end: start + 0.3, ...(display ? { display } : {}) });

/** 17/12/2026: making of WD-40+ — "replace" hid the full stop and with it the break, giving "EM VÍDEO E". */
describe("ae_word_captions: breaks follow the transcript's punctuation, the screen can hide it", () => {
  const words = [w("feito", 0), w("em", 0.3), w("vídeo.", 0.6), w("E", 0.9), w("depois", 1.2)];

  it("breaks at the full stop and hides it when stripPunctuation is on", () => {
    const b = groupWords(words, { upperCase: true, maxWords: 4, maxChars: 30, stripPunctuation: true });
    expect(b.map((x) => x.text)).toEqual(["FEITO EM VÍDEO", "E DEPOIS"]);
  });

  it("a replace that only changes the shown text keeps the break", () => {
    const fixed = words.map((x) => (x.word === "vídeo." ? { ...x, display: "vídeo" } : x));
    const b = groupWords(fixed, { upperCase: true, maxWords: 4, maxChars: 30 });
    expect(b.map((x) => x.text)).toEqual(["FEITO EM VÍDEO", "E DEPOIS"]);
  });

  it("breakOnPunctuation: false joins across sentences (old behaviour on request)", () => {
    const b = groupWords(words, { upperCase: true, maxWords: 4, maxChars: 30, breakOnPunctuation: false });
    expect(b[0].text).toBe("FEITO EM VÍDEO. E");
  });

  it("strips only leading and trailing punctuation", () => {
    expect(stripWordPunctuation("“vídeo!”")).toBe("vídeo");
    expect(stripWordPunctuation("d'água,")).toBe("d'água");
    expect(stripWordPunctuation("bem-vindo.")).toBe("bem-vindo");
    expect(stripWordPunctuation("...")).toBe("");
  });
});
