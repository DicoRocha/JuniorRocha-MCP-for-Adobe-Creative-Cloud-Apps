/**
 * Finds the Cinema 4D versions installed on this machine. After Effects links to one Cinema 4D version only through
 * Cineware: After Effects 27.0 (2027) links to Cinema 4D 2026 (Adobe, November 2026).
 */
import * as fs from "node:fs";
import * as path from "node:path";

export interface Cinema4DInstall {
  version: string;
  folder: string;
  hasCommandLine: boolean;
}

/** After Effects major version -> the Cinema 4D year Cineware links to. */
export const CINEWARE_LINK: Record<number, string> = { 27: "2026" };

export function defaultC4DRoots(platform: NodeJS.Platform = process.platform): string[] {
  if (platform === "win32") return [process.env.ProgramFiles || "C:\\Program Files"];
  if (platform === "darwin") return ["/Applications"];
  return [];
}

export function findCinema4D(roots: string[] = defaultC4DRoots()): Cinema4DInstall[] {
  const found: Cinema4DInstall[] = [];
  for (const root of roots) {
    let names: string[] = [];
    try {
      names = fs.readdirSync(root);
    } catch {
      continue;
    }
    for (const name of names) {
      const m = /^Maxon Cinema 4D (\d{4}|R\d+)/i.exec(name);
      if (!m) continue;
      const folder = path.join(root, name);
      let entries: string[] = [];
      try {
        entries = fs.readdirSync(folder);
      } catch {
        continue;
      }
      found.push({ version: m[1], folder, hasCommandLine: entries.some((e) => /^(c4dpy|Commandline)(\.exe)?$/i.test(e)) });
    }
  }
  return found.sort((a, b) => b.version.localeCompare(a.version));
}

/** Warning text when the Cinema 4D that this After Effects links to is missing, or null when all is well. */
export function cinewareWarning(aeMajor: number | undefined, installs: Cinema4DInstall[]): string | null {
  if (!aeMajor) return null;
  const need = CINEWARE_LINK[aeMajor];
  if (!need) return null;
  if (installs.some((i) => i.version === need)) return null;
  const have = installs.map((i) => i.version).join(", ") || "none";
  return `After Effects ${aeMajor} links to Cinema 4D ${need} through Cineware; installed: ${have}. The .c4d layer imports, but editing it opens the wrong (or no) Cinema 4D.`;
}
