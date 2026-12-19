/**
 * Phase 4 (Premiere): graphics placed by what is said, caption looks, audio clean-up chain.
 *
 * pr_plan_graphics reads the words of a transcript (Premiere's own, media_transcribe's words.json or given words),
 * finds numbers, lists, choices, opinions, names and calls to action, and returns a plan (word, time, graphic type,
 * position). With apply: true it places the base MOGRTs (templates/graficos, built by ae_build_graphics_templates).
 */
import { z } from "zod";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { BridgeRouter } from "../../core/bridge-router.js";
import { formatErrorResponse, formatSuccessResponse } from "../../core/image-helper.js";

export const GRAPHICS_TEMPLATES_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "templates", "graficos");

export const GRAPHIC_TYPES = ["counter", "list", "choice", "quote", "name", "cta"] as const;
export type GraphicType = (typeof GRAPHIC_TYPES)[number];

/** File name (without orientation suffix) and the Essential Graphics fields of each base template. */
export const GRAPHIC_TEMPLATES: Record<GraphicType, { file: string; title: string; fields: string[]; full: boolean }> = {
  counter: { file: "Contador", title: "Contador", fields: ["Valor", "Rotulo"], full: false },
  list: { file: "Lista", title: "Lista", fields: ["Titulo", "Item 1", "Item 2", "Item 3", "Item 4"], full: false },
  choice: { file: "Escolha", title: "Escolha dividida", fields: ["Opcao A", "Opcao B"], full: true },
  quote: { file: "Citacao", title: "Citacao", fields: ["Citacao"], full: false },
  name: { file: "Nome", title: "Nome (lower third)", fields: ["Nome", "Funcao"], full: false },
  cta: { file: "Chamada", title: "Chamada para acao", fields: ["Chamada"], full: false }
};
/** Sliders every base template exposes, in % of the frame (the graphic's anchor). */
export const POSITION_FIELDS = { x: "Posicao X (%)", y: "Posicao Y (%)" } as const;
export const ACCENT_FIELD = "Cor de destaque";
/** Size slider (% of the normal size, 0–300) of every template except the full-frame choice; vertical is already 35 % bigger. */
export const SIZE_FIELD = "Tamanho (%)";

export function templatePath(type: GraphicType, orientation: "horizontal" | "vertical", dir = GRAPHICS_TEMPLATES_DIR): string {
  return path.join(dir, `Grafico MCP ${GRAPHIC_TEMPLATES[type].file} ${orientation === "vertical" ? "Vertical" : "Horizontal"}.mogrt`);
}

export interface PlanWord {
  word: string;
  start: number;
  end: number;
}

export interface GraphicItem {
  type: GraphicType;
  start: number;
  end: number;
  trigger: string;
  sentence: string;
  values: Record<string, string>;
  zone: "top" | "upper" | "side" | "lower" | "full";
  x: number;
  y: number;
  reason: string;
}

export interface PlanOptions {
  orientation: "horizontal" | "vertical";
  captions: "bottom" | "none";
  face: "center" | "left" | "right" | "none";
  minGap?: number;
  maxPerMinute?: number;
  types?: GraphicType[];
  durationEnd?: number;
}

const strip = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}%$,.-]/gu, "");
const clean = (s: string) => s.replace(/^[^\p{L}\p{N}R$]+|[^\p{L}\p{N}%]+$/gu, "");

/** Sentences by punctuation or by pauses of 0.7 s or more. */
export function sentences(words: PlanWord[]): PlanWord[][] {
  const out: PlanWord[][] = [];
  let cur: PlanWord[] = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (cur.length && w.start - cur[cur.length - 1].end >= 0.7) {
      out.push(cur);
      cur = [];
    }
    cur.push(w);
    if (/[.!?…]$/.test(w.word.trim())) {
      out.push(cur);
      cur = [];
    }
  }
  if (cur.length) out.push(cur);
  return out;
}

const NUMBER_WORDS = new Set(
  "dois tres quatro cinco seis sete oito nove dez onze doze vinte trinta quarenta cinquenta cem cento mil milhao milhoes bilhao bilhoes metade dobro triplo two three four five six seven eight nine ten twenty fifty hundred thousand million billion half double".split(" ")
);
const UNIT_AFTER = /^(%|por\s?cento|percent|mil|milh(ao|oes)|bilh(ao|oes)|reais|dolares|dollars|k|anos|years|dias|days|horas|hours|minutos|minutes|vezes|times|kg|km)$/;
const ORDINALS = ["primeiro", "primeira", "segundo", "segunda", "terceiro", "terceira", "quarto", "quarta", "quinto", "quinta", "first", "second", "third", "fourth", "fifth"];
const LIST_LEADS = /^(dicas?|passos?|motivos?|razoes|erros?|coisas|formas|maneiras|regras|tips?|steps?|reasons?|mistakes?|ways|things|rules)$/;
const OPINION = [
  "eu acho",
  "na minha opiniao",
  "a verdade e",
  "o segredo e",
  "o problema e",
  "o mais importante",
  "ninguem te conta",
  "pouca gente sabe",
  "i think",
  "the truth is",
  "the secret is",
  "the problem is",
  "nobody tells you"
];
const CTA = [
  "clique",
  "clica",
  "inscreva",
  "se inscreve",
  "link na bio",
  "comenta",
  "comente",
  "segue",
  "siga",
  "compartilha",
  "compartilhe",
  "curte",
  "curta",
  "deixa o like",
  "deixe o like",
  "ativa o sininho",
  "salva",
  "salve",
  "acesse",
  "baixe",
  "salva esse",
  "salve esse",
  "chama no direct",
  "subscribe",
  "follow",
  "link in bio",
  "comment",
  "share this",
  "click",
  "download",
  "save this"
];
// Only a name that is introduced: two capitalised words alone are too often a product ("Photoshop Beta", "Chat GPT").
const NAME_LEADS = ["meu nome e", "eu me chamo", "me chamo", "eu sou o", "eu sou a", "eu sou", "aqui e o", "aqui e a", "sou o", "sou a", "my name is", "i am", "i'm", "com o", "com a", "segundo o", "segundo a"];
// "ou" that does not offer a choice
const NOT_CHOICE_AFTER = /^(seja|melhor|entao|nao|mais|menos|algo|outro|outra|so|apenas|qualquer)$/;
const WEAK_END = /^(o|a|os|as|um|uma|uns|umas|de|do|da|dos|das|em|no|na|esse|essa|este|esta|isso|aquele|aquela|que|e|para|pra|com|the|a|an|of|to|this|that)$/;
const WEAK_START = /^(o|a|os|as|um|uma|de|do|da|e|voce|voces|prefere|preferem|quer|querem|escolhe|usar|usa|the|a|an|do|you|prefer|want|is|it)$/;

const textOf = (ws: PlanWord[]) => ws.map((w) => w.word.trim()).join(" ").replace(/\s+([,.!?;:])/g, "$1");
const capWords = (n: number, ws: PlanWord[]) => clean(textOf(ws.slice(0, n)));

function findPhrase(ws: PlanWord[], phrase: string): number {
  const p = phrase.split(" ");
  const keys = ws.map((w) => strip(w.word).replace(/[,.]/g, ""));
  for (let i = 0; i + p.length <= keys.length; i++) if (p.every((t, k) => keys[i + k] === t)) return i;
  return -1;
}

interface Candidate {
  type: GraphicType;
  start: number;
  end: number;
  trigger: string;
  sentence: string;
  values: Record<string, string>;
  reason: string;
}

const PRIORITY: Record<GraphicType, number> = { cta: 6, name: 5, counter: 4, list: 3, choice: 2, quote: 1 };
const DURATION: Record<GraphicType, number> = { counter: 2.6, list: 6, choice: 3.2, quote: 4, name: 4, cta: 3.5 };

function candidatesIn(sent: PlanWord[]): Candidate[] {
  const out: Candidate[] = [];
  const full = clean(textOf(sent));
  const keys = sent.map((w) => strip(w.word).replace(/[,.!?]+$/, ""));
  // call to action
  let ctaAt = -1, ctaWord = "";
  for (const c of CTA) {
    const i = findPhrase(sent, c);
    if (i >= 0 && (ctaAt < 0 || i < ctaAt)) {
      ctaAt = i;
      ctaWord = c;
    }
  }
  if (ctaAt >= 0)
    out.push({ type: "cta", start: sent[ctaAt].start, end: sent[sent.length - 1].end, trigger: ctaWord, sentence: full, values: { Chamada: capWords(7, sent.slice(ctaAt)) }, reason: `call to action ("${ctaWord}")` });
  // name: only after a lead phrase ("meu nome é", "eu sou"); the role is the capitalised run after a comma
  for (const lead of NAME_LEADS) {
    const i = findPhrase(sent, lead);
    if (i < 0) continue;
    const from = i + lead.split(" ").length;
    const after: PlanWord[] = [];
    for (let k = from; k < Math.min(sent.length, from + 3); k++) {
      if (!/^\p{Lu}/u.test(sent[k].word.trim())) break;
      after.push(sent[k]);
      if (/[,.!?;:]$/.test(sent[k].word.trim())) break;
    }
    if (!after.length) continue;
    let role = "";
    const last = after[after.length - 1];
    if (/,$/.test(last.word.trim())) {
      const r: PlanWord[] = [];
      for (let k = sent.indexOf(last) + 1; k < Math.min(sent.length, sent.indexOf(last) + 5); k++) {
        const w = sent[k].word.trim();
        if (!/^\p{Lu}/u.test(w) && !/^(de|da|do|e|em)$/i.test(w)) break;
        r.push(sent[k]);
        if (/[,.!?;:]$/.test(w)) break;
      }
      while (r.length && /^(de|da|do|e|em)$/i.test(r[r.length - 1].word.trim())) r.pop();
      role = clean(textOf(r));
    }
    out.push({ type: "name", start: sent[i].start, end: after[after.length - 1].end, trigger: lead, sentence: full, values: { Nome: clean(textOf(after)), Funcao: role }, reason: `name after "${lead}"` });
    break;
  }
  // number
  for (let i = 0; i < sent.length; i++) {
    const raw = sent[i].word.trim();
    const k = keys[i];
    const isDigit = /\d/.test(raw);
    const isWord = NUMBER_WORDS.has(k);
    if (!isDigit && !isWord) continue;
    if (isWord && !isDigit && !(i + 1 < sent.length && UNIT_AFTER.test(keys[i + 1]))) continue;
    if (isDigit && /^\d{1,2}$/.test(k) && !(i + 1 < sent.length && UNIT_AFTER.test(keys[i + 1])) && !/%|R\$|\$/.test(raw)) continue;
    let j = i;
    let value = clean(raw).replace(/^R\$\s*/, "R$ ");
    if (/^R\$$/.test(raw) && i + 1 < sent.length) {
      j = i + 1;
      value = "R$ " + clean(sent[j].word);
    }
    if (j + 1 < sent.length && UNIT_AFTER.test(keys[j + 1])) {
      j++;
      const u = keys[j];
      value += u === "%" || /^por\s?cento|percent$/.test(u) ? "%" : " " + clean(sent[j].word);
    }
    const label = capWords(4, sent.slice(j + 1).filter((w) => !/^(de|do|da|dos|das|of|the|a|o|e|em)$/i.test(strip(w.word))));
    out.push({ type: "counter", start: sent[i].start, end: sent[j].end, trigger: clean(textOf(sent.slice(i, j + 1))), sentence: full, values: { Valor: value.replace(/\s+%/, "%"), Rotulo: label }, reason: "a number with its unit" });
    break;
  }
  // choice: "X ou Y" that closes a question or the sentence, with short sides ("vídeo ou carrossel?")
  const ou = keys.findIndex((k, i) => (k === "ou" || k === "or" || k === "versus" || k === "vs") && i > 0 && i < keys.length - 1 && !NOT_CHOICE_AFTER.test(keys[i + 1] ?? ""));
  const question = /\?$/.test(sent[sent.length - 1].word.trim());
  if (ou > 0 && (question || keys.length - ou <= 4)) {
    const b = sent.slice(ou + 1, Math.min(sent.length, ou + 3));
    while (b.length > 1 && WEAK_END.test(strip(b[b.length - 1].word).replace(/[,.!?]+$/, ""))) b.pop();
    const a = sent.slice(Math.max(0, ou - Math.max(1, b.length)), ou);
    while (a.length > 1 && WEAK_START.test(strip(a[0].word).replace(/[,.!?]+$/, ""))) a.shift();
    const sideA = clean(textOf(a)), sideB = clean(textOf(b));
    const weak = (ws: PlanWord[]) => ws.length === 1 && (WEAK_END.test(strip(ws[0].word).replace(/[,.!?]+$/, "")) || WEAK_START.test(strip(ws[0].word).replace(/[,.!?]+$/, "")));
    if (sideA.length >= 2 && sideB.length >= 2 && sideA.length <= 24 && sideB.length <= 24 && !weak(a) && !weak(b))
      out.push({ type: "choice", start: a[0].start, end: b[b.length - 1].end, trigger: `${sideA} ${keys[ou]} ${sideB}`, sentence: full, values: { "Opcao A": sideA, "Opcao B": sideB }, reason: `a choice ("${keys[ou]}")` });
  }
  // opinion / strong statement
  for (const o of OPINION) {
    const i = findPhrase(sent, o);
    if (i >= 0 && sent.length >= 4) {
      const words = sent.slice(i, i + 12);
      out.push({ type: "quote", start: sent[i].start, end: words[words.length - 1].end, trigger: o, sentence: full, values: { Citacao: clean(textOf(words)) }, reason: `opinion ("${o}")` });
      break;
    }
  }
  return out;
}

/** Lists: ordinals ("primeiro... segundo...") or "N dicas/passos" followed by them, across sentences. */
function listCandidates(sents: PlanWord[][]): Candidate[] {
  const out: Candidate[] = [];
  let open: { start: number; end: number; title: string; items: string[] } | null = null;
  const flush = () => {
    if (open && open.items.length >= 2) {
      const values: Record<string, string> = { Titulo: open.title };
      open.items.slice(0, 4).forEach((it, i) => (values[`Item ${i + 1}`] = it));
      out.push({ type: "list", start: open.start, end: open.end, trigger: open.items.join(" / "), sentence: open.items.join(" / "), values, reason: `a list of ${open.items.length}` });
    }
    open = null;
  };
  for (const s of sents) {
    const keys = s.map((w) => strip(w.word).replace(/[,.!?:]+$/, ""));
    const lead = keys.findIndex((k, i) => i > 0 && LIST_LEADS.test(k) && (NUMBER_WORDS.has(keys[i - 1]) || /^\d+$/.test(keys[i - 1]) || keys[i - 1] === "tres"));
    if (lead > 0) {
      flush();
      open = { start: s[lead - 1].start, end: s[s.length - 1].end, title: capWords(4, s.slice(lead - 1)), items: [] };
      continue;
    }
    const ord = keys.findIndex((k, i) => ORDINALS.includes(k) || (/^(passo|step|dica|tip)$/.test(k) && /^(\d+|um|uma|dois|duas|tres|quatro|cinco|one|two|three|four|five)$/.test(keys[i + 1] ?? "")));
    if (ord >= 0) {
      let from = ord + 1;
      if (/^(passo|step|dica|tip)$/.test(keys[ord]) && /^\d+|um|uma|dois|duas|tres$/.test(keys[from] ?? "")) from++;
      const item = capWords(5, s.slice(from).filter((w) => !/^(e|é|is|lugar)$/i.test(strip(w.word))));
      if (!item) continue;
      if (!open) open = { start: s[ord].start, end: s[s.length - 1].end, title: "", items: [] };
      open.items.push(item);
      open.end = s[s.length - 1].end;
      continue;
    }
    if (open && s[0].start - open.end > 12) flush();
  }
  flush();
  return out;
}

/** Where a graphic goes so that it does not cover the face or the captions. x/y are % of the frame (anchor). */
export function placeGraphic(type: GraphicType, o: PlanOptions): { zone: GraphicItem["zone"]; x: number; y: number } {
  const v = o.orientation === "vertical";
  const capTop = o.captions === "bottom" ? (v ? 70 : 80) : 92;
  const sideX = o.face === "left" ? 72 : o.face === "right" ? 28 : v ? 50 : 76;
  if (GRAPHIC_TEMPLATES[type].full) return { zone: "full", x: 50, y: 50 };
  switch (type) {
    case "name":
      return { zone: "lower", x: v ? 50 : 8, y: Math.min(capTop - 8, v ? 62 : 72) };
    case "cta":
      return { zone: "lower", x: 50, y: Math.min(capTop - 8, v ? 62 : 70) };
    case "counter":
      return v ? { zone: "top", x: 50, y: 16 } : { zone: "side", x: sideX, y: 40 };
    case "list":
      return v ? { zone: "top", x: 50, y: 18 } : { zone: "side", x: sideX, y: 45 };
    case "quote":
    default:
      return v ? { zone: "top", x: 50, y: 14 } : { zone: "upper", x: sideX, y: 22 };
  }
}

/**
 * The plan: candidates by priority, then spaced (one graphic every 5–8 s horizontal, 3–5 s vertical), with 1.5 s of
 * breathing after a full-screen graphic, never two at once.
 */
export function planGraphics(words: PlanWord[], o: PlanOptions): { items: GraphicItem[]; skipped: Array<{ type: GraphicType; at: number; trigger: string; why: string }> } {
  const sents = sentences(words.filter((w) => w.word && w.word.trim()));
  const allowed = new Set(o.types ?? GRAPHIC_TYPES);
  const cands = [...sents.flatMap(candidatesIn), ...listCandidates(sents)].filter((c) => allowed.has(c.type));
  const gap = o.minGap ?? (o.orientation === "vertical" ? 3 : 5);
  const perMin = o.maxPerMinute ?? (o.orientation === "vertical" ? 15 : 10);
  // strongest first, then earliest
  cands.sort((a, b) => PRIORITY[b.type] - PRIORITY[a.type] || a.start - b.start);
  const taken: GraphicItem[] = [];
  const skipped: Array<{ type: GraphicType; at: number; trigger: string; why: string }> = [];
  const end = o.durationEnd ?? (words.length ? words[words.length - 1].end + 2 : 0);
  for (const c of cands) {
    const dur = c.type === "list" ? Math.min(8, Math.max(DURATION.list, c.end - c.start + 1)) : DURATION[c.type];
    const s = Math.round(c.start * 100) / 100;
    let e = Math.round(Math.min(end, s + dur) * 100) / 100;
    const clashes = (to: number) =>
      taken.find((t) => {
        const breath = GRAPHIC_TEMPLATES[t.type].full || GRAPHIC_TEMPLATES[c.type].full ? 1.5 : 0;
        return s < t.end + gap + breath && t.start < to + gap + breath;
      });
    let clash = clashes(e);
    // a later graphic only leaves less room: shorten this one (down to 2.5 s) rather than drop it
    if (clash && clash.start > s) {
      const breath = GRAPHIC_TEMPLATES[clash.type].full || GRAPHIC_TEMPLATES[c.type].full ? 1.5 : 0;
      const to = Math.round((clash.start - gap - breath) * 100) / 100;
      if (to - s >= 2.5 && !clashes(to)) {
        e = to;
        clash = undefined;
      }
    }
    if (clash) {
      skipped.push({ type: c.type, at: s, trigger: c.trigger, why: `too close to the ${clash.type} at ${clash.start}s` });
      continue;
    }
    const inMinute = taken.filter((t) => Math.abs(t.start - s) < 30).length;
    if (inMinute >= perMin) {
      skipped.push({ type: c.type, at: s, trigger: c.trigger, why: `more than ${perMin} graphics per minute` });
      continue;
    }
    taken.push({ ...c, start: s, end: e, ...placeGraphic(c.type, o) });
  }
  taken.sort((a, b) => a.start - b.start);
  return { items: taken, skipped: skipped.sort((a, b) => a.at - b.at) };
}

/** Words from Premiere's transcript export ({text,start,duration}) or media_transcribe's words.json ({word,start,end}). */
export function normalizeWords(raw: unknown): PlanWord[] {
  // Premiere's own transcript file (pr_native_transcript outputPath): { segments: [{ words: [{ text, start, duration }] }] }
  const segs = (raw as { segments?: Array<{ words?: unknown[] }> })?.segments;
  if (!Array.isArray(raw) && Array.isArray(segs) && segs.some((sg) => Array.isArray(sg?.words)))
    return normalizeWords(segs.flatMap((sg) => (Array.isArray(sg?.words) ? sg.words : [])));
  const arr = Array.isArray(raw) ? raw : ((raw as { words?: unknown[]; wordTimes?: unknown[] })?.words ?? (raw as { wordTimes?: unknown[] })?.wordTimes ?? []);
  return (arr as Array<Record<string, unknown>>)
    .map((w) => {
      const word = String(w.word ?? w.text ?? "");
      const start = Number(w.start);
      const end = w.end !== undefined ? Number(w.end) : start + Number(w.duration ?? 0);
      return { word, start, end };
    })
    .filter((w) => w.word.trim() && Number.isFinite(w.start) && Number.isFinite(w.end));
}

/** Line breaks (\r, as After Effects text wants) so a value fits its template: quote and choice sides wrap. */
export function wrapText(text: string, max: number): string {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (cur && (cur + " " + w).length > max) {
      lines.push(cur);
      cur = w;
    } else cur = cur ? cur + " " + w : w;
  }
  if (cur) lines.push(cur);
  return lines.join("\r");
}

export function fitValues(type: GraphicType, values: Record<string, string>, orientation: "horizontal" | "vertical"): Record<string, string> {
  const v = orientation === "vertical";
  const out: Record<string, string> = { ...values };
  if (type === "quote" && out.Citacao) out.Citacao = wrapText(out.Citacao, v ? 20 : 26);
  if (type === "choice") for (const k of ["Opcao A", "Opcao B"]) if (out[k]) out[k] = wrapText(out[k], v ? 16 : 12);
  if (type === "list") for (const k of Object.keys(out)) if (/^Item/.test(k) && !out[k]) out[k] = " ";
  if (type === "name" && !out.Funcao) out.Funcao = " ";
  if (type === "counter" && !out.Rotulo) out.Rotulo = " ";
  return out;
}

// ------------------------------------------------------------------------------------------------ captions

/** Looks of the built-in caption template (fields of Legenda MCP *.mogrt). */
export const CAPTION_STYLES: Record<"limpa" | "pop" | "marca-texto", Record<string, string | number | boolean>> = {
  // no box: shadow and outline keep the text readable over a busy shirt or background (seen on real footage, 18/12/2026)
  limpa: { "Cor do texto": "#FFFFFF", "Opacidade da caixa": 0, Tamanho: 100, "Sombra (%)": 75, Contorno: 4, "Entrada animada": false },
  pop: { "Cor do texto": "#FFD60A", "Cor da caixa": "#000000", "Opacidade da caixa": 0, Tamanho: 122, "Sombra (%)": 60, Contorno: 10, "Entrada animada": true },
  "marca-texto": { "Cor do texto": "#111111", "Cor da caixa": "#FFE600", "Opacidade da caixa": 100, Tamanho: 106, "Sombra (%)": 0, Contorno: 0, "Entrada animada": true }
};

/** Bilingual captions: each cue gets the second-language cue it overlaps most, on a second line. */
export function mergeBilingual(primary: Array<{ start: number; end: number; text: string }>, secondary: Array<{ start: number; end: number; text: string }>) {
  return primary.map((p) => {
    let best: { text: string } | null = null;
    let bestO = 0;
    for (const s of secondary) {
      const o = Math.min(p.end, s.end) - Math.max(p.start, s.start);
      if (o > bestO) {
        bestO = o;
        best = s;
      }
    }
    return best ? { ...p, text: `${p.text}\r${best.text}` } : p;
  });
}

// ------------------------------------------------------------------------------------------------ audio clean-up

/** Classic effects that clean speech, in the order to apply them. Names in pt-BR and English (the UI language decides). */
export const CLEAN_AUDIO_CHAIN: Array<{ step: string; names: string[]; parameters?: Record<string, unknown> }> = [
  { step: "denoise", names: ["Eliminar ruído", "DeNoise"] },
  { step: "dereverb", names: ["Desreverberação", "DeReverb"] },
  { step: "hum", names: ["Eliminar zumbido", "DeHummer"] },
  { step: "voice", names: ["Aprimorador de voz", "Vocal Enhancer"] }
];

// ------------------------------------------------------------------------------------------------ tools

export function registerPremiereGraphicsTools(server: McpServer, router: BridgeRouter): void {
  server.tool(
    "pr_plan_graphics",
    "Graphics placed by what is said. Reads the words of a transcript (Premiere's own via clipName, media_transcribe's " +
      "words.json, or words) and finds numbers, lists, choices, opinions, names and calls to action; returns the plan " +
      "(word, time, graphic type, position) spaced one every 5–8 s horizontal / 3–5 s vertical, never over the face or " +
      "the captions, with 1.5 s of breathing after a full-screen graphic. Review the plan, then apply: true places the " +
      "base MOGRTs (counter, list, choice, quote, name, call to action; built by ae_build_graphics_templates) on a video " +
      "track. Edit items (texts, times, types) and pass them back as items to apply exactly that.",
    {
      clipName: z.string().optional().describe("Clip of the Project panel with a Premiere transcript (pr_native_transcript)."),
      wordsPath: z.string().optional().describe("words.json from media_transcribe ({ words: [{ word, start, end }] })."),
      words: z.array(z.object({ word: z.string(), start: z.number(), end: z.number() })).optional(),
      items: z
        .array(
          z.object({
            type: z.enum(GRAPHIC_TYPES),
            start: z.number().min(0),
            end: z.number().min(0),
            values: z.record(z.string(), z.string()),
            x: z.number().min(0).max(100).optional(),
            y: z.number().min(0).max(100).optional()
          })
        )
        .optional()
        .describe("An edited plan to apply as is (skips the analysis)."),
      orientation: z.enum(["horizontal", "vertical"]).optional().default("horizontal"),
      captions: z.enum(["bottom", "none"]).optional().default("bottom").describe("Where the captions are (graphics keep above them)."),
      face: z.enum(["center", "left", "right", "none"]).optional().default("center").describe("Where the speaker's face is."),
      types: z.array(z.enum(GRAPHIC_TYPES)).optional().describe("Only these kinds of graphic."),
      minGap: z.number().min(0).optional().describe("Seconds between graphics (default 5 horizontal, 3 vertical)."),
      offsetSeconds: z.number().optional().default(0).describe("Where the clip's time 0 is on the timeline."),
      apply: z.boolean().optional().default(false),
      videoTrackIndex: z.number().int().min(0).optional().default(3).describe("apply: video track for the graphics (0 = V1)."),
      templatesDir: z.string().optional().describe("apply: folder with your own 'Grafico MCP <Tipo> <Horizontal|Vertical>.mogrt' (default: the built-in ones)."),
      accent: z.string().optional().describe("apply: '#RRGGBB' brand accent for every graphic."),
      size: z.number().min(10).max(300).optional().describe("apply: size in % of the template's normal size (100) for every graphic but the split screen; the vertical templates are already 35 % bigger for phones.")
    },
    async (params) => {
      try {
        let items: GraphicItem[];
        let skipped: unknown[] = [];
        if (params.items?.length) {
          items = params.items.map((it) => {
            const pos = placeGraphic(it.type, { orientation: params.orientation, captions: params.captions, face: params.face });
            return { type: it.type, start: it.start, end: it.end, trigger: "", sentence: "", values: it.values, reason: "given", ...pos, ...(it.x !== undefined ? { x: it.x } : {}), ...(it.y !== undefined ? { y: it.y } : {}) };
          });
        } else {
          let words: PlanWord[] = [];
          if (params.words) words = params.words;
          else if (params.wordsPath) words = normalizeWords(JSON.parse(fs.readFileSync(params.wordsPath, "utf8")));
          else if (params.clipName) {
            const res = await router.dispatch("premiere", "pr.transcript", { operation: "export", clipName: params.clipName, includeWords: true, maxWords: 20000, maxSegments: 1 }, { preferBridge: "uxp", timeoutMs: 70000 });
            words = normalizeWords((res.data as { wordTimes?: unknown[] }).wordTimes ?? []);
          } else throw new Error("Give clipName, wordsPath or words (or items to apply).");
          if (!words.length) throw new Error("The transcript has no words with times (transcribe the clip first: pr_native_transcript transcribe).");
          const plan = planGraphics(words, { orientation: params.orientation, captions: params.captions, face: params.face, minGap: params.minGap, types: params.types });
          items = plan.items;
          skipped = plan.skipped.slice(0, 20);
        }
        const off = params.offsetSeconds ?? 0;
        const shown = items.map((it) => ({ type: it.type, start: Math.round((it.start + off) * 100) / 100, end: Math.round((it.end + off) * 100) / 100, values: it.values, zone: it.zone, x: it.x, y: it.y, trigger: it.trigger || undefined, reason: it.reason }));
        if (!params.apply) {
          return formatSuccessResponse({
            graphics: shown.length,
            items: shown,
            skipped,
            next: "Check the texts (shorten to 2–5 words), then call again with apply: true (or pass the edited list as items)."
          });
        }
        const placed: unknown[] = [];
        const missing = new Set<string>();
        for (const it of shown) {
          const file = templatePath(it.type, params.orientation, params.templatesDir ?? GRAPHICS_TEMPLATES_DIR);
          if (!fs.existsSync(file)) {
            missing.add(file);
            continue;
          }
          const values: Record<string, string | number> = { ...fitValues(it.type, it.values, params.orientation), [POSITION_FIELDS.x]: it.x, [POSITION_FIELDS.y]: it.y };
          if (params.accent) values[ACCENT_FIELD] = params.accent;
          if (params.size && !GRAPHIC_TEMPLATES[it.type].full) values[SIZE_FIELD] = params.size;
          const res = await router.dispatch(
            "premiere",
            "pr.mogrt.insert",
            { filePath: file, timeSeconds: it.start, durationSeconds: Math.max(0.5, it.end - it.start), videoTrackIndex: params.videoTrackIndex, audioTrackIndex: 0, values },
            { timeoutMs: 60000, undoGroup: "MCP: Graphics by speech" }
          );
          placed.push({ type: it.type, at: it.start, set: (res.data as { set?: unknown }).set ?? undefined });
        }
        if (missing.size && !placed.length)
          throw new Error(`No template found: ${[...missing][0]}. Build them once with ae_build_graphics_templates (After Effects open).`);
        return formatSuccessResponse({ placed: placed.length, items: shown, missingTemplates: [...missing], track: `V${(params.videoTrackIndex ?? 3) + 1}` });
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );

  server.tool(
    "pr_clean_audio",
    "Clean speech on audio clips with Premiere's classic effects (no AI, no credits): DeNoise, DeReverb, DeHummer and " +
      "Vocal Enhancer in that order (names in the UI language are resolved). Enhance Speech / Enhance Audio have no " +
      "scripting API in Premiere 27, so use them by hand when you need the AI version. Listen after: too much DeNoise " +
      "sounds underwater; lower its Amount with pr_set_effect_params.",
    {
      trackIndex: z.number().int().min(0).optional().default(0).describe("Audio track (0 = A1)."),
      clipIndex: z.number().int().min(0).optional(),
      allClips: z.boolean().optional().default(true),
      steps: z.array(z.enum(["denoise", "dereverb", "hum", "voice"])).optional().default(["denoise", "dereverb", "voice"])
    },
    async (params) => {
      try {
        const listRes = await router.dispatch("premiere", "pr.effect.list", { kind: "audioEffects" }, { timeoutMs: 60000 });
        const installed = ((listRes.data as { names?: string[] }).names ?? []).map(String);
        const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
        const applied: unknown[] = [];
        const notFound: string[] = [];
        for (const step of CLEAN_AUDIO_CHAIN.filter((c) => params.steps.includes(c.step as never))) {
          const name = installed.find((n) => step.names.some((c) => norm(n) === norm(c))) ?? installed.find((n) => step.names.some((c) => norm(n).includes(norm(c))));
          if (!name) {
            notFound.push(step.step);
            continue;
          }
          await router.dispatch(
            "premiere",
            "pr.effect.apply",
            { trackType: "audio", trackIndex: params.trackIndex, clipIndex: params.clipIndex ?? 0, allClips: params.clipIndex === undefined ? params.allClips : false, effectName: name, parameters: step.parameters },
            { timeoutMs: 120000, undoGroup: "MCP: Clean audio" }
          );
          applied.push({ step: step.step, effect: name });
        }
        if (!applied.length) throw new Error(`None of the clean-up effects was found (${notFound.join(", ")}). List them with pr_list_effects kind audioEffects.`);
        return formatSuccessResponse({ applied, notFound, track: `A${params.trackIndex + 1}`, next: "Play a few seconds; lower DeNoise if the voice sounds hollow." });
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );
}
