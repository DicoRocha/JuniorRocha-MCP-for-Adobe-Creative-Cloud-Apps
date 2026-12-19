import { describe, expect, it } from "vitest";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { cinewareWarning, findCinema4D } from "../../src/core/c4d-detect.js";

describe("Cinema 4D detection", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "c4d-"));
  fs.mkdirSync(path.join(root, "Maxon Cinema 4D 2026"));
  fs.writeFileSync(path.join(root, "Maxon Cinema 4D 2026", "c4dpy.exe"), "");
  fs.mkdirSync(path.join(root, "Maxon Cinema 4D 2024"));
  fs.mkdirSync(path.join(root, "Adobe"));

  it("lists the installed versions, newest first", () => {
    const list = findCinema4D([root]);
    expect(list.map((i) => i.version)).toEqual(["2026", "2024"]);
    expect(list[0].hasCommandLine).toBe(true);
    expect(list[1].hasCommandLine).toBe(false);
  });

  it("warns only when the version After Effects links to is missing", () => {
    expect(cinewareWarning(27, findCinema4D([root]))).toBeNull();
    expect(cinewareWarning(27, [{ version: "2025", folder: "x", hasCommandLine: false }])).toContain("Cinema 4D 2026");
    expect(cinewareWarning(26, [])).toBeNull();
    expect(findCinema4D([path.join(root, "missing")])).toEqual([]);
  });
});
