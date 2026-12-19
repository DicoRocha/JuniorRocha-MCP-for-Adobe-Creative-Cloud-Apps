/**
 * Phase 4.3: editing flows in Premiere that start from what is said.
 * - pr_plan_shorts: finds the stretches of a long talk that stand alone as a short (hook, payoff, length).
 * - pr_cut_from_script: first cut from a written script, matching each line to the takes' transcripts.
 * - pr_podcast_switch: multicam podcast cut by who is speaking, from each person's microphone.
 * The planning is pure (tested in tests/unit/pr-edit-flows.test.ts); Premiere only receives the cuts.
 */
import { z } from "zod";
import * as fs from "node:fs";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { BridgeRouter } from "../../core/bridge-router.js";
import { formatErrorResponse, formatSuccessResponse } from "../../core/image-helper.js";
import { loadAudio } from "../../media/ffmpeg.js";
import { normalizeWords, sentences, type PlanWord } from "./graphics.js";

const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}%]+/gu, "");
const textOf = (ws: PlanWord[]) => ws.map((w) => w.word.trim()).join(" ").replace(/\s+([,.!?;:])/g, "$1");
const r2 = (n: number) => Math.round(n * 100) / 100;

// ------------------------------------------------------------------------------------------------ shorts

export interface ShortCandidate {
  start: number;
  end: number;
  duration: number;
  hook: string;
  text: string;
  score: number;
  reasons: string[];
}

const HOOK_WORDS = /\b(segredo|erro|erros|ninguem|nunca|pare|para de|como|por que|porque voce|voce sabia|dica|truque|imagina|o problema|a verdade|cuidado|jeito|facil|rapido|gratis|secret|mistake|never|stop|how to|why|imagine|truth)\b/;
// A sentence that leans on what came before does not open a short well.
const DEPENDENT_START = /^(e|mas|entao|ai|isso|isto|ele|ela|eles|elas|tambem|depois|porque|que|ou|so que|and|but|so|then|it|this|that|also|because)\b/;
const CTA_WORDS = /\b(curte|curta|compartilha|compartilhe|comenta|comente|segue|siga|inscreva|salva|salve|link na bio|subscribe|follow|like)\b/;

function foldedText(ws: PlanWord[]): string {
  return ws
    .map((w) => w.word.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}% ]+/gu, ""))
    .join(" ");
}

/**
 * Stretches of 20–60 s (by default) that start on a sentence that stands on its own, ideally a hook (question, number,
 * strong word), and end on a full stop. Best first, never overlapping.
 */
export function planShorts(words: PlanWord[], o: { minSeconds?: number; maxSeconds?: number; target?: number; count?: number } = {}): ShortCandidate[] {
  const minS = o.minSeconds ?? 20, maxS = o.maxSeconds ?? 60, target = o.target ?? 35, count = o.count ?? 5;
  const sents = sentences(words.filter((w) => w.word && w.word.trim()));
  const cands: ShortCandidate[] = [];
  for (let i = 0; i < sents.length; i++) {
    const first = sents[i];
    const ft = foldedText(first);
    let base = 0;
    const why: string[] = [];
    if (/\?$/.test(first[first.length - 1].word.trim())) {
      base += 3;
      why.push("opens with a question");
    }
    if (/\d/.test(textOf(first))) {
      base += 2;
      why.push("number in the hook");
    }
    if (HOOK_WORDS.test(ft)) {
      base += 2;
      why.push("hook word");
    }
    if (DEPENDENT_START.test(ft)) {
      base -= 3;
      why.push("first sentence leans on what came before");
    }
    if (CTA_WORDS.test(ft)) base -= 3;
    if (first.length < 4) {
      base -= 1;
      why.push("very short first sentence");
    }
    for (let j = i; j < sents.length; j++) {
      const start = first[0].start, end = sents[j][sents[j].length - 1].end;
      const dur = end - start;
      if (dur > maxS) break;
      if (dur < minS) continue;
      const lastWord = sents[j][sents[j].length - 1].word.trim();
      let score = base;
      const reasons = [...why];
      if (/[.!]$/.test(lastWord)) {
        score += 1;
        reasons.push("ends on a full stop");
      } else score -= 1;
      const closeness = 1 - Math.min(1, Math.abs(dur - target) / target);
      score += Math.round(closeness * 2 * 10) / 10;
      const span = words.filter((w) => w.start >= start && w.end <= end);
      const rate = span.length / Math.max(1, dur);
      if (rate >= 2 && rate <= 4.2) score += 0.5;
      // a short that ends asking for a like reads as an ending: fine, but not better
      cands.push({
        start: r2(start),
        end: r2(end),
        duration: r2(dur),
        hook: textOf(first),
        text: textOf(sents.slice(i, j + 1).flat()).slice(0, 400),
        score: Math.round(score * 10) / 10,
        reasons
      });
    }
  }
  cands.sort((a, b) => b.score - a.score || a.start - b.start);
  const out: ShortCandidate[] = [];
  for (const c of cands) {
    if (out.some((t) => c.start < t.end && t.start < c.end)) continue;
    out.push(c);
    if (out.length >= count) break;
  }
  return out;
}

// ------------------------------------------------------------------------------------------------ script → first cut

export interface TakeWords {
  clip: string;
  words: PlanWord[];
}

export interface ScriptPiece {
  line: number;
  script: string;
  clip: string;
  start: number;
  end: number;
  score: number;
  said: string;
  alternatives: number;
}

export interface MissingLine {
  line: number;
  script: string;
  best: number;
  /** Where the line was said loosely (below minScore), to listen to before re-recording. */
  closest?: { clip: string; start: number; end: number; said: string };
}

/** Script lines: one per sentence or line break; empty lines and [stage notes] are dropped. */
export function scriptLines(script: string): string[] {
  return script
    .replace(/\[[^\]]*\]/g, " ")
    .split(/\r?\n|(?<=[.!?…])\s+/)
    .map((s) => s.trim())
    .filter((s) => fold(s).length > 1);
}

function lcsMatches(a: string[], b: string[]): { len: number; firstB: number; lastB: number } {
  const n = a.length, m = b.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  let i = 0, j = 0, firstB = -1, lastB = -1;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      if (firstB < 0) firstB = j;
      lastB = j;
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return { len: dp[0][0], firstB, lastB };
}

/** Other places a line was said: matches that do not overlap the chosen one, overlapping matches counted once. */
function otherTries(occ: Array<{ clip: string; s: number; e: number }>, clip: string, s: number, e: number): number {
  const rest = occ.filter((o) => o.clip !== clip || o.e < s || o.s > e).sort((a, b) => (a.clip < b.clip ? -1 : a.clip > b.clip ? 1 : a.s - b.s));
  let n = 0;
  let cur: { clip: string; e: number } | null = null;
  for (const o of rest) {
    if (cur && cur.clip === o.clip && o.s <= cur.e) cur.e = Math.max(cur.e, o.e);
    else {
      n++;
      cur = { clip: o.clip, e: o.e };
    }
  }
  return n;
}

/**
 * Each script line goes to the take where it was said best: the window of the transcript with the most script words
 * in order (LCS), trimmed to the first and last matched word. Ties go to the later take (usually the better one).
 * Lines under minScore are reported as missing, never patched from fragments.
 */
export function alignScript(script: string, takes: TakeWords[], o: { minScore?: number; padBefore?: number; padAfter?: number } = {}): { pieces: ScriptPiece[]; missing: MissingLine[] } {
  const minScore = o.minScore ?? 0.6, padB = o.padBefore ?? 0.1, padA = o.padAfter ?? 0.2;
  const lines = scriptLines(script);
  const pieces: ScriptPiece[] = [];
  const missing: MissingLine[] = [];
  const folded = takes.map((t) => ({ clip: t.clip, words: t.words, keys: t.words.map((w) => fold(w.word)) }));
  lines.forEach((line, li) => {
    const L = line.split(/\s+/).map(fold).filter(Boolean);
    if (!L.length) return;
    let best: { score: number; clip: string; s: number; e: number; words: PlanWord[] } | null = null;
    const occ: Array<{ clip: string; s: number; e: number }> = [];
    for (const t of folded) {
      const win = Math.ceil(L.length * 1.5) + 2;
      for (let k = 0; k < t.keys.length; k++) {
        if (!L.includes(t.keys[k])) continue;
        const W = t.keys.slice(k, k + win);
        const m = lcsMatches(L, W);
        if (m.firstB < 0) continue;
        const span = m.lastB - m.firstB + 1;
        // matched share of the line, minus a little for extra words said in between
        const score = m.len / L.length - Math.max(0, span - m.len) * 0.03;
        if (score >= minScore) occ.push({ clip: t.clip, s: k + m.firstB, e: k + m.lastB });
        // takes and positions are visited in order, so ">=" lets the later try win a tie
        if (!best || score >= best.score - 1e-9) {
          best = { score, clip: t.clip, s: k + m.firstB, e: k + m.lastB, words: t.words };
        }
      }
    }
    if (!best || best.score < minScore) {
      const miss: MissingLine = { line: li + 1, script: line, best: best ? Math.round(best.score * 100) / 100 : 0 };
      // A loose match (the line said with improvised words in between) is shown so the editor can listen to it.
      if (best && best.score >= 0.3) {
        miss.closest = { clip: best.clip, start: r2(best.words[best.s].start), end: r2(best.words[best.e].end), said: textOf(best.words.slice(best.s, best.e + 1)) };
      }
      missing.push(miss);
      return;
    }
    const ws = best.words;
    const prevEnd = best.s > 0 ? ws[best.s - 1].end : 0;
    const nextStart = best.e + 1 < ws.length ? ws[best.e + 1].start : ws[best.e].end + padA;
    pieces.push({
      line: li + 1,
      script: line,
      clip: best.clip,
      start: r2(Math.max(prevEnd, ws[best.s].start - padB, 0)),
      end: r2(Math.min(nextStart, ws[best.e].end + padA)),
      score: Math.round(best.score * 100) / 100,
      said: textOf(ws.slice(best.s, best.e + 1)),
      alternatives: otherTries(occ, best.clip, best.s, best.e)
    });
  });
  return { pieces, missing };
}

// ------------------------------------------------------------------------------------------------ podcast multicam

export interface SwitchSegment {
  start: number;
  end: number;
  track: number;
  who: string;
}

/** dB level of every hop-long window. */
export function levelsDb(samples: Float32Array, sr: number, hop = 0.1): number[] {
  const n = Math.floor(hop * sr);
  const out: number[] = [];
  for (let i = 0; i + n <= samples.length; i += n) {
    let acc = 0;
    for (let k = i; k < i + n; k++) acc += samples[k] * samples[k];
    out.push(10 * Math.log10(acc / n + 1e-12));
  }
  return out;
}

/**
 * Who speaks when, from one level track per microphone: a person is "on" when their mic is 10 dB over its own noise
 * floor and 6 dB over every other mic; two people on at once (or a laugh) go to the wide shot when there is one;
 * silence holds the last shot. Shots shorter than minShot merge into the one before.
 */
export function planSwitch(
  mics: Array<{ who: string; track: number; levels: number[] }>,
  o: { hop?: number; minShot?: number; wideTrack?: number; leadSeconds?: number } = {}
): SwitchSegment[] {
  const hop = o.hop ?? 0.1, minShot = o.minShot ?? 2, lead = o.leadSeconds ?? 0.2;
  const n = Math.min(...mics.map((m) => m.levels.length));
  if (!isFinite(n) || n <= 0) return [];
  const floors = mics.map((m) => {
    const s = [...m.levels.slice(0, n)].sort((a, b) => a - b);
    return s[Math.floor(s.length * 0.15)];
  });
  // smooth over 0.5 s so a breath does not flip the shot
  const smooth = mics.map((m) => {
    const w = Math.max(1, Math.round(0.5 / hop));
    const out: number[] = [];
    for (let i = 0; i < n; i++) {
      let a = 0, c = 0;
      for (let k = Math.max(0, i - w); k <= Math.min(n - 1, i + w); k++) {
        a += m.levels[k];
        c++;
      }
      out.push(a / c);
    }
    return out;
  });
  const wide = typeof o.wideTrack === "number" ? o.wideTrack : null;
  const pick: number[] = [];
  let last = wide ?? mics[0].track;
  for (let i = 0; i < n; i++) {
    const on = mics.map((m, k) => ({ k, v: smooth[k][i], over: smooth[k][i] - floors[k] })).filter((x) => x.over >= 10).sort((a, b) => b.v - a.v);
    let t = last;
    if (on.length === 1 || (on.length > 1 && on[0].v - on[1].v >= 6)) t = mics[on[0].k].track;
    else if (on.length > 1 && wide !== null) t = wide;
    pick.push(t);
    last = t;
  }
  // runs, then merge the short ones into the previous shot
  let segs: SwitchSegment[] = [];
  for (let i = 0; i < n; i++) {
    const t = pick[i];
    if (segs.length && segs[segs.length - 1].track === t) segs[segs.length - 1].end = (i + 1) * hop;
    else segs.push({ start: i * hop, end: (i + 1) * hop, track: t, who: "" });
  }
  const merged: SwitchSegment[] = [];
  for (const s of segs) {
    if (merged.length && (s.end - s.start < minShot || merged[merged.length - 1].track === s.track)) merged[merged.length - 1].end = s.end;
    else merged.push({ ...s });
  }
  if (merged.length > 1 && merged[0].end - merged[0].start < minShot) {
    merged[1].start = merged[0].start;
    merged.shift();
  }
  segs = merged;
  // the smoothing reacts late: move each cut back to where the new voice really starts, then a moment earlier,
  // as an editor cuts just before the first syllable
  for (let i = 1; i < segs.length; i++) {
    const prevTrack = segs[i - 1].track;
    const k = mics.findIndex((m) => m.track === segs[i].track);
    const who = k >= 0 ? [k] : mics.map((_m, j) => j).filter((j) => mics[j].track !== prevTrack);
    let at = Math.round(segs[i].start / hop);
    const limit = Math.max(Math.round((segs[i - 1].start + minShot / 2) / hop), at - Math.round(1.5 / hop));
    while (at - 1 > limit && who.some((j) => mics[j].levels[at - 1] - floors[j] >= 10)) at--;
    const cut = Math.max(segs[i - 1].start + minShot / 2, at * hop - lead);
    segs[i - 1].end = cut;
    segs[i].start = cut;
  }
  return segs.map((s) => ({ start: r2(s.start), end: r2(s.end), track: s.track, who: s.track === wide ? "aberto" : (mics.find((m) => m.track === s.track)?.who ?? "") }));
}

// ------------------------------------------------------------------------------------------------ tools

async function wordsOf(router: BridgeRouter, src: { clipName?: string; wordsPath?: string; words?: PlanWord[] }): Promise<PlanWord[]> {
  if (src.words) return src.words;
  if (src.wordsPath) return normalizeWords(JSON.parse(fs.readFileSync(src.wordsPath, "utf8")));
  if (src.clipName) {
    const res = await router.dispatch("premiere", "pr.transcript", { operation: "export", clipName: src.clipName, includeWords: true, maxWords: 20000, maxSegments: 1 }, { preferBridge: "uxp", timeoutMs: 70000 });
    const w = normalizeWords((res.data as { wordTimes?: unknown[] }).wordTimes ?? []);
    if (!w.length) throw new Error(`'${src.clipName}' has no transcript with word times. Transcribe it first: pr_native_transcript transcribe (language e.g. pt-pt).`);
    return w;
  }
  throw new Error("Give clipName (a transcribed clip of the Project panel), wordsPath or words.");
}

const WordsSchema = z.array(z.object({ word: z.string(), start: z.number(), end: z.number() }));

export function registerPremiereEditFlows(server: McpServer, router: BridgeRouter): void {
  server.tool(
    "pr_plan_shorts",
    "Long video to shorts, step 1: reads the transcript (Premiere's own via clipName, or a words file) and returns the " +
      "stretches that stand alone as a short — start on a sentence that does not lean on what came before (better a " +
      "question, a number or a strong word), end on a full stop, 20–60 s. Best first, never overlapping. Then for each " +
      "one: pr_duplicate_sequence, keep only that range (pr_sequence_points / pr_apply_cut_plan), pr_auto_reframe 9:16, " +
      "captions (pr_captions_as_mogrt) and graphics (pr_plan_graphics).",
    {
      clipName: z.string().optional(),
      wordsPath: z.string().optional().describe("Words file (pr_native_transcript outputPath, or media_transcribe words.json)."),
      words: WordsSchema.optional(),
      minSeconds: z.number().min(5).optional().default(20),
      maxSeconds: z.number().min(10).optional().default(60),
      targetSeconds: z.number().min(5).optional().default(35),
      count: z.number().int().min(1).max(20).optional().default(5)
    },
    async (params) => {
      try {
        const words = await wordsOf(router, params);
        const shorts = planShorts(words, { minSeconds: params.minSeconds, maxSeconds: params.maxSeconds, target: params.targetSeconds, count: params.count });
        return formatSuccessResponse({
          shorts,
          sourceSeconds: r2(words[words.length - 1].end),
          next: shorts.length
            ? "Read the hooks; keep the ones a stranger would understand without the rest of the video."
            : "No stretch fits: lower minSeconds, or the talk has no sentence that stands on its own."
        });
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );

  server.tool(
    "pr_cut_from_script",
    "First cut from a written script: each script line is found in the takes' transcripts (several clips, or several " +
      "tries inside one clip), the best take wins (ties: the later one), and the pieces go back to back on a track of " +
      "the active sequence in script order. Lines not found are reported, never patched from fragments. Plan first " +
      "(apply: false), check missing and alternatives, then apply. Transcribe the clips first (pr_native_transcript).",
    {
      script: z.string().min(3).describe("The script; one sentence or line per piece. [notes in brackets] are skipped."),
      takes: z
        .array(z.object({ clipName: z.string(), wordsPath: z.string().optional(), words: WordsSchema.optional() }))
        .min(1)
        .describe("Project clips with their words (clipName alone reads Premiere's transcript)."),
      minScore: z.number().min(0.3).max(1).optional().default(0.6).describe("Share of the line's words that must be said, in order."),
      apply: z.boolean().optional().default(false),
      timeSeconds: z.number().min(0).optional().default(0).describe("apply: where the cut starts on the timeline."),
      videoTrackIndex: z.number().int().min(0).optional().default(0)
    },
    async (params) => {
      try {
        const takes: TakeWords[] = [];
        for (const t of params.takes) takes.push({ clip: t.clipName, words: await wordsOf(router, { clipName: t.wordsPath || t.words ? undefined : t.clipName, wordsPath: t.wordsPath, words: t.words }) });
        const plan = alignScript(params.script, takes, { minScore: params.minScore });
        const total = r2(plan.pieces.reduce((a, p) => a + (p.end - p.start), 0));
        if (!params.apply) return formatSuccessResponse({ ...plan, seconds: total, next: plan.missing.length ? "Some lines were not said (or said very differently): listen to closest where given, then record them or edit the script to what was said." : "Apply with apply: true on an empty sequence (or a free track)." });
        let at = params.timeSeconds ?? 0;
        const placed: unknown[] = [];
        for (const p of plan.pieces) {
          const res = await router.dispatch(
            "premiere",
            "pr.cut.assemble",
            { clipNameOrPath: p.clip, keep: [{ start: p.start, end: p.end }], timeSeconds: at, videoTrackIndex: params.videoTrackIndex },
            { timeoutMs: 70000, undoGroup: "MCP: Cut from script" }
          );
          const d = res.data as { endSeconds?: number; timelineEnd?: number };
          placed.push({ line: p.line, clip: p.clip, at: r2(at) });
          at = Number(d.timelineEnd ?? d.endSeconds ?? at + (p.end - p.start));
        }
        return formatSuccessResponse({ placed: placed.length, pieces: plan.pieces, missing: plan.missing, endsAt: r2(at) });
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );

  server.tool(
    "pr_podcast_switch",
    "Multicam podcast cut by voice: one microphone file per person (aligned with the timeline) says who is talking; " +
      "the camera tracks stacked in the active sequence are cut there and every camera but the speaker's is disabled. " +
      "Both talking (or laughing) goes to the wide shot when given; silence holds the shot; shots under minShot merge. " +
      "Plan first (apply: false). Sync the cameras first (same start), each on its own video track.",
    {
      mics: z
        .array(z.object({ who: z.string(), audioPath: z.string(), videoTrackIndex: z.number().int().min(0) }))
        .min(2)
        .max(6)
        .describe("Each person's mic file and the video track of their camera."),
      wideTrackIndex: z.number().int().min(0).optional().describe("Video track of the wide shot (both on camera)."),
      offsetSeconds: z.number().optional().default(0).describe("Where the mic files start on the timeline."),
      minShot: z.number().min(0.5).max(10).optional().default(2),
      apply: z.boolean().optional().default(false)
    },
    async (params) => {
      try {
        const mics = [];
        for (const m of params.mics) mics.push({ who: m.who, track: m.videoTrackIndex, levels: levelsDb(await loadAudio(m.audioPath, 16000), 16000, 0.1) });
        const off = params.offsetSeconds ?? 0;
        const segs = planSwitch(mics, { minShot: params.minShot, wideTrack: params.wideTrackIndex }).map((s) => ({ ...s, start: r2(s.start + off), end: r2(s.end + off) }));
        const share: Record<string, number> = {};
        for (const s of segs) share[s.who] = r2((share[s.who] ?? 0) + s.end - s.start);
        if (!params.apply) return formatSuccessResponse({ shots: segs.length, timeOnScreen: share, segments: segs.slice(0, 300), next: "Apply with apply: true." });
        const tracks = [...new Set([...params.mics.map((m) => m.videoTrackIndex), ...(params.wideTrackIndex !== undefined ? [params.wideTrackIndex] : [])])];
        const cuts = segs.slice(1).map((s) => s.start);
        if (cuts.length)
          await router.dispatch("premiere", "pr.timeline.edit", { operation: "razor", times: cuts, tracks: tracks.map((i) => ({ type: "video", index: i })) }, { timeoutMs: 600000, undoGroup: "MCP: Podcast switch" });
        const res = await router.dispatch("premiere", "pr.clips.enableByTime", { tracks, segments: segs.map((s) => ({ start: s.start, end: s.end, track: s.track })) }, { timeoutMs: 120000, undoGroup: "MCP: Podcast switch" });
        return formatSuccessResponse({ shots: segs.length, timeOnScreen: share, cuts: cuts.length, ...(res.data as object) });
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );
}
