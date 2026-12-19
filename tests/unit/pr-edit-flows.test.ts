import { describe, expect, it } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";
import { alignScript, planShorts, planSwitch, scriptLines } from "../../src/tools/premiere/edit-flows.js";
import type { PlanWord } from "../../src/tools/premiere/graphics.js";

// Premiere transcripts of three real takes (a talking head about a Photoshop Beta feature), 18/12/2026.
const load = (n: string): PlanWord[] => JSON.parse(fs.readFileSync(path.join(__dirname, "../fixtures/transcricoes", `junior_${n}.json`), "utf8")).words;
const A = load("170825"), B = load("170917"), C = load("171350");

function joined(): PlanWord[] {
  const out: PlanWord[] = [];
  let off = 0;
  for (const w of [A, B, C]) {
    for (const x of w) out.push({ word: x.word, start: x.start + off, end: x.end + off });
    off = out[out.length - 1].end + 1;
  }
  return out;
}

describe("pr_plan_shorts", () => {
  const shorts = planShorts(joined(), { count: 4 });

  it("puts the question hook first", () => {
    expect(shorts[0].start).toBe(0);
    expect(shorts[0].hook).toMatch(/^Nunca recebeu/);
    expect(shorts[0].reasons).toContain("opens with a question");
  });

  it("keeps every short inside the length and apart from the others", () => {
    for (const s of shorts) {
      expect(s.duration).toBeGreaterThanOrEqual(20);
      expect(s.duration).toBeLessThanOrEqual(60);
    }
    for (let i = 0; i < shorts.length; i++) for (let j = i + 1; j < shorts.length; j++) expect(shorts[i].end <= shorts[j].start || shorts[j].end <= shorts[i].start).toBe(true);
  });

  it("never opens on the call to action", () => {
    expect(shorts.some((s) => /^(Curte|Comenta|E aí, curtiu)/.test(s.hook))).toBe(false);
  });
});

describe("pr_cut_from_script", () => {
  const takes = [
    { clip: "VID_20261108_170825.mp4", words: A },
    { clip: "VID_20261108_170917.mp4", words: B },
    { clip: "VID_20261108_171350.mp4", words: C }
  ];

  it("splits the script into lines and skips [notes]", () => {
    expect(scriptLines("Primeira frase. Segunda frase!\n[corte]\nTerceira")).toEqual(["Primeira frase.", "Segunda frase!", "Terceira"]);
  });

  it("finds each line in the take where it was said, in script order", () => {
    const { pieces, missing } = alignScript(
      "Ele removeu todo o texto que tinha na imagem e criou tudo isso em camadas à parte.\n" +
        "Nunca recebeu uma arte feita no chat GPT do seu cliente para você ter que refazer?\n" +
        "Eu sou Júnior Rocha, Adobe Expert.",
      takes
    );
    expect(missing).toEqual([]);
    expect(pieces.map((p) => p.clip)).toEqual(["VID_20261108_170917.mp4", "VID_20261108_170825.mp4", "VID_20261108_171350.mp4"]);
    expect(pieces[1].start).toBe(0);
    for (const p of pieces) expect(p.end).toBeGreaterThan(p.start);
  });

  it("reports a line that was not said instead of patching it", () => {
    const { missing } = alignScript("Essa frase nunca foi dita no vídeo.", takes);
    expect(missing.length).toBe(1);
  });

  it("points to a loose take when the line was said with improvised words in between", () => {
    const { pieces, missing } = alignScript("Na barra contextual, nós temos converter texto em camadas.", takes);
    expect(pieces).toEqual([]);
    expect(missing[0].closest?.clip).toBe("VID_20261108_170917.mp4");
    expect(missing[0].closest?.said).toMatch(/converter texto em camadas/);
  });

  it("a retake later in the clip wins a tie", () => {
    const w = (t: string, at: number) => t.split(" ").map((x, i) => ({ word: x, start: at + i * 0.3, end: at + i * 0.3 + 0.25 }));
    const take = [...w("hoje eu vou mostrar um truque.", 0), ...w("hoje eu vou mostrar um truque.", 10)];
    const { pieces } = alignScript("Hoje eu vou mostrar um truque.", [{ clip: "x", words: take }]);
    expect(pieces[0].start).toBeGreaterThanOrEqual(9.8);
    expect(pieces[0].alternatives).toBe(1);
  });
});

describe("pr_podcast_switch", () => {
  // 0.1 s windows: A talks 0–6 s, both laugh 6–9 s, B talks 9–14 s with a 0.5 s blip from A at 11 s
  const n = 140;
  const lv = (on: (t: number) => boolean) => Array.from({ length: n }, (_x, i) => (on(i / 10) ? -20 : -60));
  const micA = lv((t) => t < 9 || (t >= 11 && t < 11.5));
  const micB = lv((t) => t >= 6);

  it("cuts to the speaker, the wide shot when both talk, and ignores short blips", () => {
    const segs = planSwitch(
      [
        { who: "Ana", track: 1, levels: micA },
        { who: "Bia", track: 2, levels: micB }
      ],
      { wideTrack: 0, minShot: 1.5 }
    );
    expect(segs.map((s) => s.who)).toEqual(["Ana", "aberto", "Bia"]);
    expect(segs[0].start).toBe(0);
    expect(segs[segs.length - 1].end).toBeCloseTo(14, 1);
    // cut a little before the next person starts
    expect(segs[1].start).toBeLessThan(6);
  });

  it("without a wide shot, two at once holds the current camera", () => {
    const segs = planSwitch(
      [
        { who: "Ana", track: 1, levels: micA },
        { who: "Bia", track: 2, levels: micB }
      ],
      { minShot: 1.5 }
    );
    expect(segs.map((s) => s.who)).toEqual(["Ana", "Bia"]);
  });
});
