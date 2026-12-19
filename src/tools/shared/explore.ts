/**
 * Phase 7: discovery. jradb_explore turns the skill cards (frontmatter entrega/pecas/fornecer/exemplos/depois) and
 * the recipe cards (skills/_shared/receitas.json) into a short menu for the person: what can be made from what they
 * have, what they must provide, and a request ready to copy. Three uses:
 *   - no arguments: "comece aqui" - one question, the paths per material and the two next steps;
 *   - pergunta: 3 to 5 suggestions for that material or goal;
 *   - depois: after a delivery, "com isso você também pode..." from the skill's `depois` field.
 * Read-only: it never opens an app.
 */
import { z } from "zod";
import * as fs from "node:fs";
import * as path from "node:path";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { formatErrorResponse, formatSuccessResponse } from "../../core/image-helper.js";
import { findRecipeCards, findSkills, listSkills, loadRecipeCards, resolveSkillsRoot, skillTerms, type SkillEntry } from "./skills.js";

export interface Suggestion {
  titulo: string;
  entrega: string;
  fornecer: string;
  pedido: string;
  via: string;
}

/** Materials the person may have, with the words that name them and the areas whose skills use them. */
export const MATERIALS: Array<{ id: string; rotulo: string; palavras: string[]; busca: string; inicio: string }> = [
  { id: "fotos", rotulo: "Fotos", palavras: ["foto", "fotos", "imagem", "imagens", "retrato", "ensaio", "raw", "produto"], busca: "foto retrato produto tratamento recorte fundo cartaz post", inicio: "foto-fundamentos" },
  { id: "video", rotulo: "Um vídeo gravado", palavras: ["video", "videos", "gravacao", "gravei", "live", "podcast", "aula", "depoimento", "entrevista", "reels"], busca: "video reels cortes legendas podcast roteiro depoimento", inicio: "video-fluxos-de-edicao" },
  { id: "logo", rotulo: "Um logo ou marca", palavras: ["logo", "marca", "identidade", "kit"], busca: "logo marca vinheta manual papelaria pacote", inicio: "motion-logo-e-vinheta" },
  { id: "texto", rotulo: "Um texto ou ideia", palavras: ["texto", "ideia", "roteiro", "conteudo", "artigo", "aula", "curso"], busca: "carrossel roteiro post apresentacao manual", inicio: "roteiro-carrossel" },
  { id: "musica", rotulo: "Uma música", palavras: ["musica", "trilha", "audio", "cancao", "letra"], busca: "lyric video batida musica letra", inicio: "motion-lyric-video" },
  { id: "modelo3d", rotulo: "Um modelo 3D", palavras: ["3d", "glb", "gltf", "modelo", "obj", "c4d"], busca: "modelo glb produto girando estudio camera orbita", inicio: "motion-3d-produto" }
];

const firstExample = (s: SkillEntry) => s.card?.exemplos[0] ?? "";

function suggestionFromSkill(s: SkillEntry): Suggestion | null {
  if (!s.card) return null;
  return {
    titulo: s.card.pecas.split(",")[0].trim() || s.name,
    entrega: s.card.entrega,
    fornecer: s.card.fornecer,
    pedido: firstExample(s) || s.description.split(".")[0],
    via: `skill ${s.name}`
  };
}

export function detectMaterials(text: string): string[] {
  const terms = skillTerms(text);
  if (/\b3d\b/i.test(text)) terms.push("3d");
  return MATERIALS.filter((m) => m.palavras.some((p) => terms.some((t) => t === p || (t.length >= 4 && (t.startsWith(p) || p.startsWith(t)))))).map((m) => m.id);
}

/** 3-5 suggestions for what the person has or wants: skills with a card first, then one-call recipes. */
export function exploreQuestion(root: string, pergunta: string, limit = 5): { materiais: string[]; sugestoes: Suggestion[] } {
  const all = listSkills(root);
  const byName = new Map(all.map((s) => [s.name, s]));
  const materiais = detectMaterials(pergunta);
  const query = [pergunta, ...materiais.map((m) => MATERIALS.find((x) => x.id === m)!.busca)].join(" ");
  const out: Suggestion[] = [];
  const seen = new Set<string>();
  for (const m of findSkills(root, query, limit * 3)) {
    const s = byName.get(m.name);
    if (!s || seen.has(s.name)) continue;
    const sug = suggestionFromSkill(s);
    if (!sug) continue;
    seen.add(s.name);
    out.push(sug);
    if (out.length >= limit) break;
  }
  if (out.length < limit) {
    for (const r of findRecipeCards(root, query, limit)) {
      if (out.length >= limit) break;
      out.push({
        titulo: r.nome,
        entrega: r.entrega,
        fornecer: r.entradas.obrigatorio.join(", "),
        pedido: `${r.nome}${r.entradas.obrigatorio.length ? ` com ${r.entradas.obrigatorio[0]}` : ""}`,
        via: `receita ${r.tool}`
      });
    }
  }
  return { materiais, sugestoes: out.slice(0, Math.max(3, limit)) };
}

/** After a delivery: the next pieces named in the skill's `depois` field (or found through the tool's skill). */
export function exploreAfter(root: string, depois: string, limit = 3): { origem: string | null; sugestoes: Suggestion[] } {
  const all = listSkills(root);
  const byName = new Map(all.map((s) => [s.name, s]));
  let origin = byName.get(depois) ?? null;
  if (!origin) {
    // a tool: the first skill whose text names it
    origin =
      all.find((s) => {
        try {
          return fs.readFileSync(path.join(s.dir, "SKILL.md"), "utf8").includes(depois);
        } catch {
          return false;
        }
      }) ?? null;
  }
  const names = (origin?.card?.depois ?? "")
    .split(/[;,]|\s+e\s+/)
    .map((x) => x.replace(/\(.*?\)/g, "").trim())
    .filter((x) => byName.has(x));
  const out: Suggestion[] = [];
  for (const n of names) {
    const sug = suggestionFromSkill(byName.get(n)!);
    if (sug) out.push(sug);
    if (out.length >= limit) break;
  }
  // also the neighbours (vizinhas) when `depois` is short
  if (out.length < limit && origin?.card?.vizinhas) {
    for (const n of origin.card.vizinhas.split(/[;,]/).map((x) => x.replace(/\(.*?\)/g, "").trim())) {
      if (out.length >= limit) break;
      const s = byName.get(n);
      if (!s || names.includes(n)) continue;
      const sug = suggestionFromSkill(s);
      if (sug) out.push(sug);
    }
  }
  return { origem: origin?.name ?? null, sugestoes: out };
}

/** "Comece aqui": at most one question, one path per material, two next steps. */
export function startHere(root: string): { pergunta: string; caminhos: Array<{ material: string; caminho: Suggestion | null }>; proximosPassos: string[] } {
  const byName = new Map(listSkills(root).map((s) => [s.name, s]));
  const caminhos = MATERIALS.map((m) => {
    const s = byName.get(m.inicio);
    return { material: m.rotulo, caminho: (s && suggestionFromSkill(s)) || exploreQuestion(root, m.busca, 1).sugestoes[0] || null };
  });
  return {
    pergunta: "O que você tem em mãos agora: fotos, um vídeo, um logo, um texto, uma música ou um modelo 3D?",
    caminhos,
    proximosPassos: [
      "Diga o material e o que quer no fim (ex.: 'tenho um vídeo de 20 minutos e quero 3 cortes para o Reels').",
      "Se tiver um kit de marca (kit-de-marca.json), diga onde está; sem kit, escolha uma família de estilo (editorial, suico, minimalista...)."
    ]
  };
}

export function registerExploreTool(server: McpServer, root: string = resolveSkillsRoot()): void {
  server.tool(
    "jradb_explore",
    "Discovery menu for the person (read-only, opens no app). No arguments: 'comece aqui' - one question, one path per " +
      "material (fotos, vídeo, logo, texto, música, modelo 3D) and two next steps. pergunta: 3-5 suggestions for what " +
      "they have or want ('o que dá para fazer com um vídeo de depoimento?'), each with what it delivers, what to provide " +
      "and a request ready to copy. depois: a skill or tool just used, for a one-line 'com isso você também pode...' " +
      "after a delivery. Show the result as a short numbered menu with the request in quotes; then follow the skills.",
    {
      pergunta: z.string().optional().describe("What the person has or wants, in their words."),
      depois: z.string().optional().describe("Skill name or tool name just delivered (e.g. 'video-reels' or 'id_recipe_flyer')."),
      limit: z.number().int().min(3).max(5).optional().default(4)
    },
    async ({ pergunta, depois, limit }) => {
      try {
        if (!fs.existsSync(root)) throw Object.assign(new Error(`Skills folder not found: ${root}.`), { code: "SKILLS_NOT_FOUND" });
        if (depois) {
          const r = exploreAfter(root, depois, Math.min(3, limit));
          return formatSuccessResponse({
            ...r,
            mostrar: r.sugestoes.length
              ? `Uma linha no fim da entrega: "Com isso você também pode: ${r.sugestoes.map((s) => s.titulo).join(", ")}."`
              : "Nada a sugerir depois desta entrega."
          });
        }
        if (pergunta) {
          const r = exploreQuestion(root, pergunta, limit);
          return formatSuccessResponse({
            ...r,
            mostrar: "Mostre como menu numerado: título, o que entrega, o que a pessoa fornece e o pedido entre aspas para copiar."
          });
        }
        return formatSuccessResponse({
          ...startHere(root),
          receitasDisponiveis: loadRecipeCards(root).length,
          mostrar: "Faça só a pergunta, mostre os caminhos em uma linha cada e termine com os dois próximos passos."
        });
      } catch (err) {
        return formatErrorResponse(err);
      }
    }
  );
}
