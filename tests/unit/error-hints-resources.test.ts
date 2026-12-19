import { describe, it, expect } from "vitest";
import { getErrorHint } from "../../src/core/error-hints.js";

describe("scratch disk and memory errors", () => {
  it("recognises a full scratch disk from the app's message and says not to retry", () => {
    const h = getErrorHint("EXTENDSCRIPT_ERROR", "Could not complete your request because the scratch disks are full.");
    expect(h?.recoverable).toBe(false);
    expect(h?.hint).toMatch(/scratch disk/);
    expect(getErrorHint("SCRATCH_DISK_FULL")?.recoverable).toBe(false);
  });
  it("recognises out of memory in English and Portuguese", () => {
    expect(getErrorHint(undefined, "Could not complete the command because there is not enough memory (RAM).")?.recoverable).toBe(false);
    expect(getErrorHint(undefined, "Memória insuficiente para concluir")?.recoverable).toBe(false);
    expect(getErrorHint("OUT_OF_MEMORY")?.hint).toMatch(/Purge/);
  });
  it("leaves other errors alone", () => {
    expect(getErrorHint("APP_BUSY")?.recoverable).toBe(true);
  });
});
