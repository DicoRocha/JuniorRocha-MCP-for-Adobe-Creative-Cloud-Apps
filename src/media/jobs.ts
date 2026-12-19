/**
 * Long media work (transcription, analysis of long files, aerender renders) runs as a job: the tool waits up to
 * `waitSeconds` and, if the work is not done, answers with a job id to poll. Keeps every call inside
 * the ~80 s window of a remote device link.
 *
 * 17/12/2026: jobs lived only in the memory of the server process. After the process restarted, media_job_status
 * answered "No media job" while aerender was still rendering. Each job is now also written to disk with the pid
 * of its external process (aerender), so any server process can report it while that process is alive.
 */
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { usageDir } from "../core/usage-log.js";

export interface Job<T = unknown> {
  id: string;
  kind: string;
  status: "running" | "done" | "failed";
  startedAt: number;
  finishedAt?: number;
  result?: T;
  error?: { code: string; message: string };
  label?: string;
  /** External process doing the work (aerender) and its files, so the job can be followed from another process. */
  pid?: number;
  outputPath?: string;
  logPath?: string;
  /** True when the record was read from disk (written by another or an earlier server process). */
  fromDisk?: boolean;
}

const jobs = new Map<string, Job>();
const DISK_KEEP_MS = 24 * 60 * 60 * 1000;

export function jobsDir(): string {
  if (process.env.JRADB_MCP_JOBS_DIR) return process.env.JRADB_MCP_JOBS_DIR;
  // The test suite (run by SETUP) must not leave fake jobs in the real logs folder.
  if (process.env.VITEST) return path.join(os.tmpdir(), "jradb-test-jobs");
  return path.join(path.dirname(usageDir()), "jobs");
}

/** How recent a write to a render's temporary or output file must be to count as "still rendering". */
export const RENDER_ACTIVITY_MS = 90_000;

/**
 * Signs that a render is still going without a server watching it (17/12/2026: on Windows aerender.exe hands the
 * render to another After Effects process, so its own pid ends while the render goes on). aerender writes
 * "<name><guid>.m4v" / ".aac" next to the output and renames them at the end: a recent write to any file of that
 * name, or a running aerender / AfterFX.com process, means the render is alive.
 */
export function renderActivity(outputPath: string | undefined, now: number = Date.now()): { active: boolean; files: string[] } {
  if (!outputPath) return { active: false, files: [] };
  const dir = path.dirname(outputPath);
  const stem = path.parse(outputPath).name.toLowerCase();
  const files: string[] = [];
  let active = false;
  try {
    for (const f of fs.readdirSync(dir)) {
      if (!f.toLowerCase().startsWith(stem)) continue;
      const full = path.join(dir, f);
      if (path.resolve(full).toLowerCase() === path.resolve(outputPath).toLowerCase()) continue;
      try {
        const st = fs.statSync(full);
        if (now - st.mtimeMs <= RENDER_ACTIVITY_MS) {
          active = true;
          files.push(`${f} (${Math.round(st.size / 1048576)} MB)`);
        }
      } catch {
        /* vanished meanwhile: the render is renaming it */
      }
    }
  } catch {
    /* folder not there yet */
  }
  return { active, files };
}

let renderProcCache: { at: number; running: boolean } | null = null;

/** True when an aerender or headless After Effects render process runs on this machine (cached 5 s). */
export function renderProcessRunning(now: number = Date.now()): boolean {
  if (process.env.JRADB_MCP_RENDER_PROC === "off") return false;
  if (renderProcCache && now - renderProcCache.at < 5000) return renderProcCache.running;
  let running = false;
  try {
    if (process.platform === "win32") {
      const out = spawnSync("tasklist", ["/FO", "CSV", "/NH"], { encoding: "utf8", windowsHide: true, timeout: 4000 }).stdout || "";
      running = /"(aerender\.exe|AfterFX\.com)"/i.test(out);
    } else {
      const out = spawnSync("ps", ["-axo", "comm"], { encoding: "utf8", timeout: 4000 }).stdout || "";
      running = /aerender/i.test(out);
    }
  } catch {
    running = false;
  }
  renderProcCache = { at: now, running };
  return running;
}

function jobFile(id: string): string {
  return path.join(jobsDir(), `${id.replace(/[^A-Za-z0-9_-]/g, "")}.json`);
}

/** Writes the job record (best effort: a full disk must never break the work itself). */
export function persistJob(job: Job): void {
  try {
    fs.mkdirSync(jobsDir(), { recursive: true });
    const { fromDisk: _fd, ...rec } = job;
    const tmp = `${jobFile(job.id)}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(rec));
    try {
      fs.renameSync(tmp, jobFile(job.id));
    } catch {
      // Windows: an antivirus or indexer holding the file makes the rename fail; write in place instead.
      fs.writeFileSync(jobFile(job.id), JSON.stringify(rec));
      try {
        fs.rmSync(tmp, { force: true });
      } catch {
        /* leftover tmp is harmless */
      }
    }
  } catch {
    /* diagnostics only */
  }
}

function pidAlive(pid: number | undefined): boolean {
  if (!pid) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return (e as { code?: string }).code === "EPERM";
  }
}

/**
 * A job read from disk, written by a server process that is gone: it is running while its process lives or the
 * render shows activity; then its output file decides. A "lost" verdict is never written back, so a render that
 * finishes later still turns "done" (17/12/2026: a render was reported MEDIA_JOB_LOST while it was still writing).
 */
function readDiskJob(id: string): Job | undefined {
  let rec: Job;
  try {
    rec = JSON.parse(fs.readFileSync(jobFile(id), "utf8")) as Job;
  } catch {
    return undefined;
  }
  rec.fromDisk = true;
  if (rec.status !== "running" || jobs.has(id)) return rec;
  if (!rec.pid && !rec.outputPath) return rec; // nothing to judge by
  const now = Date.now();
  const activity = renderActivity(rec.outputPath, now);
  const young = now - rec.startedAt < 3 * 60 * 60 * 1000;
  const procAlive = (!!rec.pid && pidAlive(rec.pid)) || (rec.kind === "render" && young && renderProcessRunning(now));
  let bytes = -1;
  let outAge = Infinity;
  try {
    if (rec.outputPath) {
      const st = fs.statSync(rec.outputPath);
      bytes = st.size;
      outAge = now - st.mtimeMs;
    }
  } catch {
    bytes = -1;
  }
  if (activity.active || (procAlive && !(bytes > 0 && outAge > RENDER_ACTIVITY_MS))) {
    rec.status = "running";
    (rec as Job & { activity?: string[] }).activity = activity.files;
    return rec;
  }
  rec.finishedAt = rec.finishedAt ?? now;
  if (bytes > 0) {
    rec.status = "done";
    rec.result = { outputPath: rec.outputPath, bytes, mb: Math.round((bytes / 1048576) * 10) / 10, logPath: rec.logPath, recovered: true } as never;
    persistJob(rec);
    return rec;
  }
  rec.status = "failed";
  rec.error = {
    code: "MEDIA_JOB_LOST",
    message:
      "No render process, no recent write to the render's temporary files and no output file. If the output appears later, " +
      "media_job_status reports the job as done."
  };
  return rec;
}

export function startJob<T>(kind: string, work: (job: Job<T>) => Promise<T>, label?: string, meta: Partial<Pick<Job, "outputPath" | "logPath">> = {}): { job: Job<T>; promise: Promise<void> } {
  const job: Job<T> = { id: randomUUID().slice(0, 8), kind, status: "running", startedAt: Date.now(), label, ...meta };
  jobs.set(job.id, job as Job);
  persistJob(job as Job);
  const promise = work(job).then(
    (result) => {
      job.status = "done";
      job.result = result;
      job.finishedAt = Date.now();
      persistJob(job as Job);
    },
    (err: unknown) => {
      job.status = "failed";
      const e = err as { code?: string; message?: string };
      job.error = { code: e?.code || "MEDIA_JOB_FAILED", message: e?.message || String(err) };
      job.finishedAt = Date.now();
      persistJob(job as Job);
    }
  );
  // Forget finished jobs in memory after an hour (the disk record stays a day).
  promise.finally(() => setTimeout(() => jobs.delete(job.id), 60 * 60 * 1000).unref?.());
  return { job, promise };
}

/** Records the pid of the external process a job started (aerender), on disk too. */
export function setJobPid(job: Job, pid: number | undefined): void {
  if (!pid) return;
  job.pid = pid;
  persistJob(job);
}

/** Starts a job and waits up to waitMs for it. */
export async function runJob<T>(kind: string, work: () => Promise<T>, waitMs: number, label?: string): Promise<Job<T>> {
  const { job, promise } = startJob(kind, work, label);
  await Promise.race([promise, new Promise((r) => setTimeout(r, Math.max(0, waitMs)).unref?.())]);
  return job;
}

export function getJob(id: string): Job | undefined {
  return jobs.get(id) ?? readDiskJob(id);
}

/** Waits up to `ms` for a job to leave "running" (re-reading the disk record for jobs of another process). */
export async function waitForJob(id: string, ms: number): Promise<Job | undefined> {
  const until = Date.now() + Math.max(0, ms);
  let job = getJob(id);
  while (job && job.status === "running" && Date.now() < until) {
    await new Promise((r) => setTimeout(r, Math.min(1000, Math.max(50, until - Date.now()))));
    job = getJob(id);
  }
  return job;
}

export function listJobs(): Job[] {
  const all = new Map<string, Job>();
  try {
    for (const f of fs.readdirSync(jobsDir())) {
      if (!f.endsWith(".json")) continue;
      const full = path.join(jobsDir(), f);
      try {
        if (Date.now() - fs.statSync(full).mtimeMs > DISK_KEEP_MS) {
          fs.rmSync(full, { force: true });
          continue;
        }
      } catch {
        continue;
      }
      const j = readDiskJob(f.replace(/\.json$/, ""));
      if (j) all.set(j.id, j);
    }
  } catch {
    /* no jobs dir yet */
  }
  for (const j of jobs.values()) all.set(j.id, j);
  return [...all.values()];
}

/** Last progress line aerender wrote ("PROGRESS:  0:00:01:15 (46): 0 Seconds"). */
export function lastProgress(logPath: string | undefined): string | undefined {
  if (!logPath) return undefined;
  try {
    const text = fs.readFileSync(logPath, "utf8").slice(-4000);
    const lines = text.split(/\r?\n/).filter((l) => /PROGRESS:/.test(l));
    const last = lines[lines.length - 1];
    return last ? last.replace(/^.*PROGRESS:\s*/, "").trim() : undefined;
  } catch {
    return undefined;
  }
}

export function jobView(job: Job): Record<string, unknown> {
  const elapsed = ((job.finishedAt ?? Date.now()) - job.startedAt) / 1000;
  const base: Record<string, unknown> = { jobId: job.id, kind: job.kind, status: job.status, elapsedSeconds: Math.round(elapsed) };
  if (job.label) base.label = job.label;
  if (job.status === "done") base.result = job.result;
  if (job.status === "failed") base.error = job.error;
  if (job.status === "running") {
    const prog = lastProgress(job.logPath);
    let logFresh = !job.fromDisk;
    try {
      if (job.fromDisk && job.logPath) logFresh = Date.now() - fs.statSync(job.logPath).mtimeMs <= RENDER_ACTIVITY_MS;
    } catch {
      logFresh = false;
    }
    if (prog && logFresh) base.progress = prog; // a log nobody writes any more would show a stale frame
    const act = (job as Job & { activity?: string[] }).activity;
    if (act && act.length) base.writing = act;
    if (job.fromDisk) base.note = "Followed from disk (the server that started it restarted): status comes from the render's files and processes.";
    if (job.outputPath) base.outputPath = job.outputPath;
    base.next = "Call media_job_status with this jobId and waitSeconds (up to 50) to wait for it.";
  }
  return base;
}

/** Tests only: forget the in-memory jobs, as a server restart does. */
export function __forgetJobsInMemory(): void {
  jobs.clear();
}
