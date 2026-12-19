/**
 * Fonts: read the names inside a .ttf/.otf/.ttc (name table), install a font for the current user (Windows: the
 * per-user Fonts folder + HKCU registry value; macOS: ~/Library/Fonts), and resolve a display name ("Arial Bold",
 * "Georgia") to the PostScript name Photoshop wants.
 */
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync } from "node:child_process";

export interface FontNames {
  family?: string;
  subfamily?: string;
  fullName?: string;
  postScriptName?: string;
}

function decodeName(buf: Buffer, platformId: number): string {
  if (platformId === 0 || platformId === 3) {
    let s = "";
    for (let i = 0; i + 1 < buf.length; i += 2) s += String.fromCharCode(buf.readUInt16BE(i));
    return s;
  }
  return buf.toString("latin1");
}

/** Names from the 'name' table of a TrueType/OpenType font (first font of a .ttc). */
export function readFontNames(file: string): FontNames {
  const data = fs.readFileSync(file);
  let offset = 0;
  if (data.toString("latin1", 0, 4) === "ttcf") offset = data.readUInt32BE(12);
  const numTables = data.readUInt16BE(offset + 4);
  let nameOffset = -1;
  for (let i = 0; i < numTables; i++) {
    const rec = offset + 12 + i * 16;
    if (data.toString("latin1", rec, rec + 4) === "name") {
      nameOffset = data.readUInt32BE(rec + 8);
      break;
    }
  }
  if (nameOffset < 0) throw new Error(`No name table in ${path.basename(file)}: not a TrueType/OpenType font.`);
  const count = data.readUInt16BE(nameOffset + 2);
  const strings = nameOffset + data.readUInt16BE(nameOffset + 4);
  const found: Record<number, { score: number; value: string }> = {};
  for (let i = 0; i < count; i++) {
    const r = nameOffset + 6 + i * 12;
    const platformId = data.readUInt16BE(r);
    const languageId = data.readUInt16BE(r + 4);
    const nameId = data.readUInt16BE(r + 6);
    if (![1, 2, 4, 6, 16, 17].includes(nameId)) continue;
    const len = data.readUInt16BE(r + 8);
    const off = data.readUInt16BE(r + 10);
    const value = decodeName(data.subarray(strings + off, strings + off + len), platformId).replace(/\0/g, "").trim();
    if (!value) continue;
    // Windows English first, then any Windows, then Mac Roman.
    const score = platformId === 3 && languageId === 0x409 ? 3 : platformId === 3 ? 2 : 1;
    if (!found[nameId] || found[nameId].score < score) found[nameId] = { score, value };
  }
  return {
    family: found[16]?.value ?? found[1]?.value,
    subfamily: found[17]?.value ?? found[2]?.value,
    fullName: found[4]?.value,
    postScriptName: found[6]?.value
  };
}

export interface InstallResult {
  file: string;
  installedTo: string;
  alreadyInstalled: boolean;
  names: FontNames;
  registry?: string;
}

const FONT_EXT = /\.(ttf|otf|ttc)$/i;

/** Installs one font file for the current user. No admin rights needed. */
export function installFontForUser(file: string, opts: { platform?: NodeJS.Platform; home?: string; localAppData?: string; dryRun?: boolean } = {}): InstallResult {
  if (!FONT_EXT.test(file)) throw Object.assign(new Error(`Not a font file (.ttf, .otf, .ttc): ${file}`), { code: "INVALID_PARAMS" });
  if (!fs.existsSync(file)) throw Object.assign(new Error(`Font file not found: ${file}`), { code: "FILE_NOT_FOUND" });
  const names = readFontNames(file);
  const platform = opts.platform ?? process.platform;
  const base = path.basename(file);
  if (platform === "win32") {
    const local = opts.localAppData ?? process.env.LOCALAPPDATA ?? path.join(opts.home ?? os.homedir(), "AppData", "Local");
    const dir = path.join(local, "Microsoft", "Windows", "Fonts");
    const dest = path.join(dir, base);
    const already = fs.existsSync(dest) && fs.statSync(dest).size === fs.statSync(file).size;
    const kind = /\.otf$/i.test(base) ? "OpenType" : "TrueType";
    const valueName = `${names.fullName || names.family || base.replace(FONT_EXT, "")} (${kind})`;
    if (!opts.dryRun) {
      fs.mkdirSync(dir, { recursive: true });
      if (!already) fs.copyFileSync(file, dest);
      execFileSync("reg", ["add", "HKCU\\Software\\Microsoft\\Windows NT\\CurrentVersion\\Fonts", "/v", valueName, "/t", "REG_SZ", "/d", dest, "/f"], { windowsHide: true });
      // Tell running apps that the font list changed (WM_FONTCHANGE to all top-level windows).
      try {
        execFileSync(
          "powershell.exe",
          [
            "-NoProfile",
            "-NonInteractive",
            "-Command",
            "Add-Type -Namespace W -Name U -MemberDefinition '[DllImport(\"user32.dll\")] public static extern int SendMessageTimeout(int h,int m,int w,int l,int f,int t,out int r);'; $r=0; [void][W.U]::SendMessageTimeout(0xffff,0x1D,0,0,2,3000,[ref]$r)"
          ],
          { windowsHide: true, timeout: 15000 }
        );
      } catch {
        /* the font is installed either way; apps see it at the latest after a restart */
      }
    }
    return { file, installedTo: dest, alreadyInstalled: already, names, registry: `HKCU\\...\\Fonts\\${valueName}` };
  }
  if (platform === "darwin") {
    const dir = path.join(opts.home ?? os.homedir(), "Library", "Fonts");
    const dest = path.join(dir, base);
    const already = fs.existsSync(dest) && fs.statSync(dest).size === fs.statSync(file).size;
    if (!opts.dryRun) {
      fs.mkdirSync(dir, { recursive: true });
      if (!already) fs.copyFileSync(file, dest);
    }
    return { file, installedTo: dest, alreadyInstalled: already, names };
  }
  throw Object.assign(new Error(`Installing fonts is supported on Windows and macOS, not ${platform}.`), { code: "UNSUPPORTED" });
}

export interface FontEntry {
  postScriptName: string;
  family: string;
  style: string;
}

const REGULAR = /^(regular|roman|book|normal|plain)$/i;
const norm = (s: string) => s.toLowerCase().replace(/[\s_-]+/g, "");

/**
 * Picks the PostScript name for a font given as PostScript name, "Family Style" or "Family" (regular style).
 * Returns null when nothing matches.
 */
export function pickFont(name: string, fonts: FontEntry[]): FontEntry | null {
  const n = norm(name);
  return (
    fonts.find((f) => f.postScriptName === name) ??
    fonts.find((f) => norm(f.postScriptName) === n) ??
    fonts.find((f) => norm(`${f.family} ${f.style}`) === n) ??
    fonts.find((f) => norm(f.family) === n && REGULAR.test(f.style)) ??
    fonts.find((f) => norm(f.family) === n) ??
    null
  );
}
