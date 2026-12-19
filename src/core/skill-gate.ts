/**
 * Skills first (21/11/2026, asked by the author): no task in the Adobe apps may start without the craft skills.
 * Every tool that creates or changes something passes this gate. Until the agent has looked up the skills in this
 * server session (jradb_find_skills or jradb_get_skill), such a tool answers SKILLS_REQUIRED and nothing runs.
 *
 * Modes (JRADB_MCP_SKILLS_GATE): "strict" (default) blocks; "notice" runs the tool and adds a reminder to the
 * answer; "off" disables the gate.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { usageDir } from "./usage-log.js";

export type SkillGateMode = "strict" | "notice" | "off";

interface GateState {
  consulted: boolean;
  loaded: string[];
  searches: string[];
  /** Apps covered by the skills looked up for the current request ("*" = every app). */
  apps: Set<string>;
  lastActivity: number;
}

const state: GateState = { consulted: false, loaded: [], searches: [], apps: new Set(), lastActivity: 0 };

/*
 * 17/12/2026: the gate lived only in the server process. When the client restarted the server in the middle of an
 * approved job, every tool answered SKILLS_REQUIRED again. The state is now also kept on disk, one file per MCP
 * client (Claude, ChatGPT, Antigravity...), and a restarted server of the same client picks it up while the request
 * is still within the idle window. Skills looked up before are named in the message, to reload them at once.
 */
let clientName = "default";
let restoreTried = false;
let previousLoaded: string[] = [];
let lastPersist = 0;

/** Called once the MCP client is known (initialize handshake). */
export function setSkillGateClient(name: string | undefined): void {
  const clean = String(name || "").toLowerCase().replace(/[^a-z0-9_-]+/g, "-").slice(0, 40);
  if (clean && clean !== clientName) {
    clientName = clean;
    restoreTried = false;
  }
}

function stateFile(): string | null {
  const dir = process.env.JRADB_MCP_SKILL_STATE_DIR || (process.env.VITEST ? "" : path.dirname(usageDir()));
  return dir ? path.join(dir, `skill-gate-${clientName}.json`) : null;
}

function persist(now: number, force = false): void {
  if (!force && now - lastPersist < 30000) return;
  const file = stateFile();
  if (!file) return;
  lastPersist = now;
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(
      file,
      JSON.stringify({ consulted: state.consulted, loaded: state.loaded, searches: state.searches.slice(-5), apps: [...state.apps], lastActivity: state.lastActivity })
    );
  } catch {
    /* the gate still works in memory */
  }
}

function restoreOnce(now: number): void {
  if (restoreTried || state.consulted) return;
  restoreTried = true;
  const file = stateFile();
  if (!file) return;
  try {
    const rec = JSON.parse(fs.readFileSync(file, "utf8")) as { consulted?: boolean; loaded?: string[]; searches?: string[]; apps?: string[]; lastActivity?: number };
    previousLoaded = Array.isArray(rec.loaded) ? rec.loaded.slice(0, 12) : [];
    if (rec.consulted && rec.lastActivity && now - rec.lastActivity <= idleMs()) {
      state.consulted = true;
      state.loaded = previousLoaded.slice();
      state.searches = Array.isArray(rec.searches) ? rec.searches : [];
      state.apps = new Set(Array.isArray(rec.apps) ? rec.apps : []);
      state.lastActivity = rec.lastActivity;
    }
  } catch {
    /* nothing saved yet */
  }
}

/** "Reload: jradb_get_skill { name: 'a' }, ..." for the skills of the previous request, or "". */
function reloadHint(): string {
  const names = (state.loaded.length ? state.loaded : previousLoaded).filter((n) => n && n !== "list" && n !== "studio-router");
  if (!names.length) return "";
  return ` Skills looked up last time: ${names.join(", ")}. If the request is the same, reload them at once with jradb_get_skill { name } for each.`;
}

/**
 * A new request must look its skills up again (23/11/2026, asked by the author). The server does not see the
 * messages, so it reads two signs: work moves to an app no looked-up skill covers (a photo session that turns to
 * video), or the session was idle for JRADB_MCP_SKILLS_IDLE_MIN minutes (default 60) since the last lookup or change.
 */
export function appsOfSkill(name: string): string[] {
  const n = name.toLowerCase();
  if (/^app-(code-mode)$|^pipeline-/.test(n)) return ["*"];
  const m = /^app-(photoshop|illustrator|indesign|lightroom|premiere|after-effects)$/.exec(n);
  if (m) return [m[1]];
  if (n.startsWith("foto-")) return ["lightroom", "photoshop"];
  if (n.startsWith("video-")) return ["premiere", "after-effects"];
  if (n.startsWith("motion-")) return ["after-effects"];
  if (n.startsWith("print-")) return ["indesign", "illustrator"];
  if (n.startsWith("vetor-")) return ["illustrator"];
  if (/^(craft|social|design|ads)-/.test(n)) return ["photoshop", "illustrator", "indesign"];
  return [];
}

const PREFIX_APP: Record<string, string> = { ps: "photoshop", ai: "illustrator", id: "indesign", lr: "lightroom", pr: "premiere", ae: "after-effects" };

export function appOfTool(name: string): string | null {
  return PREFIX_APP[name.split("_")[0]] ?? null;
}

function idleMs(): number {
  const v = Number(process.env.JRADB_MCP_SKILLS_IDLE_MIN);
  return (Number.isFinite(v) && v > 0 ? v : 60) * 60000;
}

/** Why a gated tool needs a fresh lookup now, or null. */
function freshLookupReason(name: string, now: number): string | null {
  restoreOnce(now);
  if (!state.consulted) return "no skill has been looked up in this session yet";
  if (state.lastActivity && now - state.lastActivity > idleMs()) {
    return `the session was idle for more than ${Math.round(idleMs() / 60000)} min, so this is probably a new request`;
  }
  const app = appOfTool(name);
  if (app && !state.apps.has("*") && !state.apps.has(app)) {
    return `the work moved to ${app} and no skill looked up for this request covers it (looked up: ${state.loaded.join(", ") || "searches only"})`;
  }
  return null;
}

export function skillGateMode(): SkillGateMode {
  const v = String(process.env.JRADB_MCP_SKILLS_GATE || "strict").toLowerCase();
  return v === "off" || v === "notice" ? v : "strict";
}

/** Called by jradb_get_skill (name = the skill loaded, or "studio-router") and jradb_find_skills (search text). */
export function markSkillsConsulted(entry: { skill?: string; search?: string; matches?: string[] }, now: number = Date.now()): void {
  restoreOnce(now);
  if (state.lastActivity && now - state.lastActivity > idleMs()) {
    // a lookup after a long pause starts a new request: coverage starts over
    state.apps = new Set();
    state.loaded = [];
  }
  state.consulted = true;
  state.lastActivity = now;
  if (entry.skill && !state.loaded.includes(entry.skill)) state.loaded.push(entry.skill);
  if (entry.skill) for (const a of appsOfSkill(entry.skill)) state.apps.add(a);
  for (const m of entry.matches ?? []) for (const a of appsOfSkill(m)) state.apps.add(a);
  if (entry.search) state.searches.push(entry.search.slice(0, 120));
  persist(now, true);
}

/** A gated tool ran: the request is still going. */
export function markGatedActivity(now: number = Date.now()): void {
  state.lastActivity = now;
  persist(now);
}

export function skillGateState(): { mode: SkillGateMode; consulted: boolean; loaded: string[]; searches: string[]; apps: string[] } {
  return { mode: skillGateMode(), consulted: state.consulted, loaded: [...state.loaded], searches: [...state.searches], apps: [...state.apps] };
}

/** Test helper: back to a fresh session. */
export function resetSkillGate(): void {
  restoreTried = false;
  previousLoaded = [];
  lastPersist = 0;
  state.consulted = false;
  state.loaded = [];
  state.searches = [];
  state.apps = new Set();
  state.lastActivity = 0;
}

/** Tools that only read, look, plan or manage the session: never gated. Everything else creates or changes work. */
const READ_ONLY =
  /^(jradb_(get_status|get_skill|find_skills|usage|api|code|batch|launch_app|checkpoint|inspect_dom|contact_sheet)|media_(job_status|analyze_audio)|pr_expect_project)$|_(get|list)_|^(ps|ae|pr|ai|id|lr)_list_|_find_|_inspect_objects$|^ai_preflight$|_audit_|_audit$|_info$|_preview$|_snapshot$|_contact_sheet$|_layer_tree$|_property_tree$|_stats$|_measure_landings$|_sequence_state$|_get_layers$|_list_documents$|_list_fonts$|_list_compositions$|_list_effects$|_list_presets$|_list_clip_effects$|_list_actions$|_list_develop_presets$/;

export function isGatedTool(name: string): boolean {
  return !READ_ONLY.test(name);
}

export const SKILLS_REQUIRED_MESSAGE =
  "Skills first: this tool creates or changes work, and no skill has been looked up in this session yet. " +
  "Call jradb_find_skills with the task in plain words (or jradb_get_skill with no arguments for the router), tell the " +
  "person which skills you will follow and ask whether to go ahead with them, load each one with jradb_get_skill " +
  "{ name }, then run this tool again following the skill's steps and exit gate.";

const NEW_REQUEST_MESSAGE =
  "Skills first, again for each new request: call jradb_find_skills with what the person asks for now, tell them which " +
  "skills you will follow, load them with jradb_get_skill { name } and run this tool again.";

/** Returns an error to answer with, or null when the tool may run. */
export function checkSkillGate(name: string, now: number = Date.now()): Error | null {
  if (!isGatedTool(name) || skillGateMode() !== "strict") return null;
  const why = freshLookupReason(name, now);
  if (!why) {
    markGatedActivity(now);
    return null;
  }
  const msg = (state.consulted ? `${NEW_REQUEST_MESSAGE} Reason: ${why}.` : SKILLS_REQUIRED_MESSAGE) + `${reloadHint()} (blocked: ${name})`;
  return Object.assign(new Error(msg), { code: "SKILLS_REQUIRED" });
}

/** "notice" mode: text appended to the answer of a gated tool run without the lookup the request needs. */
export function skillGateNotice(name: string, now: number = Date.now()): string | null {
  if (!isGatedTool(name) || skillGateMode() !== "notice") return null;
  const why = freshLookupReason(name, now);
  markGatedActivity(now);
  if (!why) return null;
  return state.consulted ? `Notice: ${name} ran although ${why}. ${NEW_REQUEST_MESSAGE}` : `Notice: ${name} ran before any skill was looked up. ${SKILLS_REQUIRED_MESSAGE}`;
}
