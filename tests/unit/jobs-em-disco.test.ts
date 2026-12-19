import { describe, it, expect, beforeAll } from "vitest";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawn } from "node:child_process";

/** 17/12/2026: after the server restarted, media_job_status said "No media job" while aerender was still rendering. */
describe("media jobs survive a server restart", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "jr-jobs-"));
  beforeAll(() => {
    process.env.JRADB_MCP_JOBS_DIR = dir;
    process.env.JRADB_MCP_RENDER_PROC = "off"; // a real aerender running on this machine must not change the result
  });

  it("reports a render as running while its process lives, with aerender's last progress line", async () => {
    const jobs = await import("../../src/media/jobs.js");
    const child = spawn(process.execPath, ["-e", "setTimeout(() => {}, 4000)"], { stdio: "ignore" });
    const log = path.join(dir, "r.log");
    fs.writeFileSync(log, "PROGRESS:  Start\nPROGRESS:  0:00:01:15 (46): 0 Seconds\n");
    const out = path.join(dir, "out.mp4");
    const { job } = jobs.startJob("render", (j) => {
      jobs.setJobPid(j, child.pid);
      return new Promise<never>(() => undefined); // the watching process "dies" before it finishes
    }, "aerender out.mp4", { outputPath: out, logPath: log });
    jobs.__forgetJobsInMemory();
    const seen = jobs.getJob(job.id)!;
    expect(seen.status).toBe("running");
    expect(jobs.jobView(seen).progress).toBe("0:00:01:15 (46): 0 Seconds");
    // aerender finishes and leaves the file: the next status says done.
    fs.writeFileSync(out, Buffer.alloc(2048));
    child.kill();
    await new Promise((r) => child.on("exit", r));
    const done = await jobs.waitForJob(job.id, 3000);
    expect(done!.status).toBe("done");
    expect((done!.result as { recovered?: boolean }).recovered).toBe(true);
  });

  it("marks a job failed when its process ended without an output file", async () => {
    const jobs = await import("../../src/media/jobs.js");
    const child = spawn(process.execPath, ["-e", "0"], { stdio: "ignore" });
    await new Promise((r) => child.on("exit", r));
    const { job } = jobs.startJob("render", (j) => {
      jobs.setJobPid(j, child.pid);
      return new Promise<never>(() => undefined);
    }, "x", { outputPath: path.join(dir, "missing.mp4") });
    jobs.__forgetJobsInMemory();
    expect(jobs.getJob(job.id)!.status).toBe("failed");
    expect(jobs.listJobs().some((j) => j.id === job.id)).toBe(true);
  });

  it("keeps a render running while its temporary files grow, although the aerender launcher already exited (17/12/2026)", async () => {
    const jobs = await import("../../src/media/jobs.js");
    const sub = fs.mkdtempSync(path.join(dir, "out-"));
    const out = path.join(sub, "MO_explicativo_v2.mp4");
    const launcher = spawn(process.execPath, ["-e", "0"], { stdio: "ignore" });
    await new Promise((r) => launcher.on("exit", r));
    const { job } = jobs.startJob("render", (j) => {
      jobs.setJobPid(j, launcher.pid);
      return new Promise<never>(() => undefined);
    }, "aerender MO_explicativo_v2.mp4", { outputPath: out });
    jobs.__forgetJobsInMemory();
    const temp = path.join(sub, "MO_explicativo_v2{4B1E-77A0}.m4v");
    fs.writeFileSync(temp, Buffer.alloc(4096));
    const running = jobs.getJob(job.id)!;
    expect(running.status).toBe("running");
    expect(jobs.jobView(running).writing).toEqual([expect.stringContaining("MO_explicativo_v2{4B1E-77A0}.m4v")]);
    // aerender renames its temporary file to the output at the end.
    fs.renameSync(temp, out);
    const old = (Date.now() - 5 * 60 * 1000) / 1000;
    fs.utimesSync(out, old, old);
    expect(jobs.getJob(job.id)!.status).toBe("done");
  });

  it("never writes a 'lost' verdict: an output that appears later still turns the job done", async () => {
    const jobs = await import("../../src/media/jobs.js");
    const sub = fs.mkdtempSync(path.join(dir, "late-"));
    const out = path.join(sub, "late.mp4");
    const dead = spawn(process.execPath, ["-e", "0"], { stdio: "ignore" });
    await new Promise((r) => dead.on("exit", r));
    const { job } = jobs.startJob("render", (j) => {
      jobs.setJobPid(j, dead.pid);
      return new Promise<never>(() => undefined);
    }, "late", { outputPath: out });
    jobs.__forgetJobsInMemory();
    expect(jobs.getJob(job.id)!.error?.code).toBe("MEDIA_JOB_LOST");
    fs.writeFileSync(out, Buffer.alloc(1024));
    const old = (Date.now() - 5 * 60 * 1000) / 1000;
    fs.utimesSync(out, old, old);
    expect(jobs.getJob(job.id)!.status).toBe("done");
  });
});
