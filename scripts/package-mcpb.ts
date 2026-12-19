/**
 * Packages the unified MCP as a Claude Desktop extension (.mcpb): manifest + dist + production node_modules +
 * skills + templates + ExtendScript handlers (COM fallback) + app panels (bridges). Phase 4, item 6.
 *
 *   npm run build && npx tsx scripts/package-mcpb.ts [--no-install]   → release/<version>/jr-adb-mcp-bridge-<version>.mcpb
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { buildMcpbManifest } from "../src/core/mcpb.js";
import { collectFiles, writeZip } from "../src/core/zip.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

async function toolList(): Promise<Array<{ name: string; description: string }>> {
  const { Client } = await import("@modelcontextprotocol/sdk/client/index.js");
  const { InMemoryTransport } = await import("@modelcontextprotocol/sdk/inMemory.js");
  // List every tool, the AI ones included, whatever this machine's AI features setting is.
  process.env.JRADB_MCP_AI = "credits";
  const { createAdobeMcpServer } = await import("../src/server.js");
  const rt = createAdobeMcpServer({ enableOsFallback: false, toolMode: "full" });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await rt.server.connect(a);
  const c = new Client({ name: "pack", version: "1" });
  await c.connect(b);
  const tools = (await c.listTools()).tools.map((t) => ({ name: t.name, description: t.description ?? "" }));
  await c.close();
  return tools;
}

/**
 * The speech engine (sherpa-onnx, Whisper/Parakeet) and ffmpeg are optional dependencies: npm installs only the
 * binaries of this computer, and the production install above leaves optional packages out. Without them the
 * installed extension answered TRANSCRIBER_NOT_INSTALLED and FFMPEG_NOT_FOUND (19/12/2026), so they are copied from
 * this folder's node_modules (SETUP.bat runs npm install first). Only this platform's binaries go in.
 */
function bundleMediaEngines(stageModules: string): string[] {
  const plat = process.platform === "win32" ? "win" : process.platform;
  const wanted = ["sherpa-onnx-node", `sherpa-onnx-${plat}-${process.arch}`, "ffmpeg-static"];
  const done: string[] = [];
  for (const name of wanted) {
    const src = path.join(root, "node_modules", name);
    if (!fs.existsSync(path.join(src, "package.json"))) {
      console.warn(`WARNING: ${name} is not in node_modules; the package will lack it (run npm install, with optional dependencies).`);
      continue;
    }
    if (name === "ffmpeg-static" && !fs.readdirSync(src).some((f) => /^ffmpeg(\.exe)?$/.test(f))) {
      console.warn("WARNING: ffmpeg-static has no ffmpeg binary (its install script did not run); the package will lack ffmpeg.");
      continue;
    }
    fs.cpSync(src, path.join(stageModules, name), { recursive: true, dereference: true });
    done.push(name);
  }
  return done;
}

async function main() {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  if (!fs.existsSync(path.join(root, "dist", "index.js"))) throw new Error("dist/index.js missing: run npm run build first.");
  const stage = path.join(root, "build", "mcpb");
  fs.rmSync(stage, { recursive: true, force: true });
  fs.mkdirSync(stage, { recursive: true });
  const manifest = buildMcpbManifest({ version: pkg.version, tools: await toolList() });
  fs.writeFileSync(path.join(stage, "manifest.json"), JSON.stringify(manifest, null, 2));
  const prodPkg = { name: pkg.name, version: pkg.version, type: "module", main: "dist/index.js", dependencies: pkg.dependencies };
  fs.writeFileSync(path.join(stage, "package.json"), JSON.stringify(prodPkg, null, 2));
  if (!process.argv.includes("--no-install")) {
    execSync("npm install --omit=dev --omit=optional --no-audit --no-fund --ignore-scripts", { cwd: stage, stdio: "inherit" });
  }
  const bundled = bundleMediaEngines(path.join(stage, "node_modules"));
  const skipMaps = /\.(map|d\.ts)$/;
  const entries = [
    { name: "manifest.json", data: fs.readFileSync(path.join(stage, "manifest.json")) },
    { name: "package.json", data: fs.readFileSync(path.join(stage, "package.json")) },
    ...collectFiles(path.join(root, "dist"), "dist", skipMaps),
    ...collectFiles(path.join(root, "src", "extendscript"), "src/extendscript"),
    ...collectFiles(path.join(root, "skills"), "skills"),
    ...collectFiles(path.join(root, "bridges"), "bridges", /(^|\/)(node_modules|\.git)(\/|$)/),
    { name: "templates/README.md", data: fs.readFileSync(path.join(root, "templates", "README.md")) },
    ...collectFiles(path.join(root, "templates", "legendas"), "templates/legendas", /\.aep$/),
    ...collectFiles(path.join(root, "templates", "graficos"), "templates/graficos", /\.aep$/),
    ...collectFiles(path.join(stage, "node_modules"), "node_modules", /(^|\/)(\.bin|test|tests|docs)(\/|$)|\.(md|map|d\.ts)$/)
  ];
  // Each version has its own folder (release/<version>/): other versions are never touched.
  const relDir = path.join(root, "release", pkg.version);
  const out = path.join(relDir, `${pkg.name}-${pkg.version}.mcpb`);
  fs.mkdirSync(relDir, { recursive: true });
  for (const f of fs.readdirSync(relDir)) {
    if (/\.mcpb$/i.test(f) && f !== path.basename(out)) fs.rmSync(path.join(relDir, f), { force: true });
  }
  writeZip(out, entries);
  const mb = (fs.statSync(out).size / 1048576).toFixed(1);
  console.log(`${out} — ${entries.length} files, ${mb} MB, ${(manifest.tools as unknown[]).length} tools`);
  console.log(`Media engines inside: ${bundled.length ? bundled.join(", ") : "none"} (${process.platform}-${process.arch} only).`);
  console.log("Install: double-click the .mcpb (Claude Desktop → Settings → Extensions). Then install the app panels once.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
