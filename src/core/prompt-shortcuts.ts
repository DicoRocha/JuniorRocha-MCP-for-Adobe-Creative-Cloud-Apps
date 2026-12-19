/**
 * MCP prompts as shortcuts (/carrossel, /logo, /vinheta, /reels, /remover-fundo…): each one names the skills to load,
 * the one-call recipes that make the piece (cards from skills/_shared/receitas.json) and how to use a style family.
 * Clients that show prompts as slash commands (Claude Desktop, Cursor…) list them; the text is built from the cards,
 * so a card change shows up here too.
 */
import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { loadRecipeCards, resolveSkillsRoot } from "../tools/shared/skills.js";

export interface PromptShortcut {
  name: string;
  title: string;
  description: string;
  skills: string[];
  recipes: string[];
  /** What to ask the person when the request leaves it open. */
  ask: string[];
}

export const PROMPT_SHORTCUTS: PromptShortcut[] = [
  {
    name: "carrossel",
    title: "Carrossel para Instagram",
    description: "Carrossel de vários cards (comum ou sem emendas), do roteiro à exportação.",
    skills: ["roteiro-carrossel", "social-carrossel", "social-carrossel-seamless"],
    recipes: ["ps_recipe_carousel_setup", "ps_recipe_carousel_split", "ai_recipe_carousel_artboards"],
    ask: ["tema e público", "quantos cards", "com emendas contínuas ou cards separados"]
  },
  {
    name: "post",
    title: "Post e anúncio estático",
    description: "Arte-chave de post, story e anúncio em todos os formatos.",
    skills: ["social-post", "design-adaptacao-formatos"],
    recipes: ["ps_recipe_social_set", "ps_recipe_pop_out"],
    ask: ["mensagem principal", "formatos (feed, story, anúncio)", "foto ou produto"]
  },
  {
    name: "thumbnail",
    title: "Capa e thumbnail",
    description: "Capa de vídeo ou thumbnail com rosto ou produto saindo da moldura.",
    skills: ["social-thumbnail"],
    recipes: ["ps_recipe_pop_out"],
    ask: ["título curto", "foto principal"]
  },
  {
    name: "logo",
    title: "Logo e pacote de marca",
    description: "Logo, selo e o pacote de arquivos da marca no Illustrator.",
    skills: ["vetor-logo-e-selo", "vetor-pacote-de-marca"],
    recipes: ["ai_recipe_logo_package"],
    ask: ["nome da marca", "o que ela faz e para quem", "logo existente ou criar do zero"]
  },
  {
    name: "vinheta",
    title: "Vinheta e revelação de logo",
    description: "Abertura animada com o logo no After Effects.",
    skills: ["motion-logo-e-vinheta"],
    recipes: ["ae_create_logo_reveal", "ae_create_title_card"],
    ask: ["arquivo do logo", "duração", "com ou sem som"]
  },
  {
    name: "lower-third",
    title: "Lower third e gráficos de vídeo",
    description: "Nome e cargo, contador e cartela para vídeo, exportáveis para o Premiere.",
    skills: ["motion-graficos-de-video"],
    recipes: ["ae_create_lower_third", "ae_create_counter"],
    ask: ["nomes e cargos", "formato do vídeo (16:9 ou 9:16)"]
  },
  {
    name: "reels",
    title: "Reels de fala",
    description: "Reels a partir de uma gravação de fala: cortes, legendas, trilha e exportação.",
    skills: ["roteiro-reels-shorts", "video-fala-limpa", "video-reels", "video-legendas-e-som"],
    recipes: ["pr_assemble_reel"],
    ask: ["arquivo da gravação", "duração alvo", "estilo de legenda"]
  },
  {
    name: "remover-fundo",
    title: "Remover fundo",
    description: "Recorte do sujeito ou do produto com fundo transparente ou novo.",
    skills: ["foto-recorte-e-composicao", "foto-produto"],
    recipes: ["ps_recipe_remove_background", "ps_recipe_product_shot"],
    ask: ["foto", "fundo transparente, cor ou cena"]
  },
  {
    name: "flyer",
    title: "Flyer ou cartaz para impressão",
    description: "Flyer ou cartaz no InDesign, com sangria e PDF de gráfica.",
    skills: ["print-flyer-cartaz"],
    recipes: ["id_recipe_flyer"],
    ask: ["tamanho (A4, A5, cartaz)", "texto e imagem", "gráfica ou impressão em casa"]
  },
  {
    name: "revelar-fotos",
    title: "Revelar fotos em lote",
    description: "Triagem e revelação de um ensaio ou evento no Lightroom Classic a partir de uma foto aprovada.",
    skills: ["foto-triagem-e-lote", "foto-revelacao"],
    recipes: ["lr_recipe_batch_develop"],
    ask: ["coleção ou pasta", "foto de referência aprovada"]
  }
];

export function shortcutText(s: PromptShortcut, args: { pedido?: string; estilo?: string; kit?: string }): string {
  const cards = loadRecipeCards(resolveSkillsRoot());
  const lines: string[] = [];
  lines.push(`Atalho /${s.name}: ${s.title}.`);
  if (args.pedido) lines.push(`Pedido: "${args.pedido}".`);
  lines.push("");
  lines.push(`1. Chame jradb_find_skills com o pedido e carregue com jradb_get_skill: ${s.skills.join(", ")} (e as de revisão que ele indicar).`);
  lines.push("2. Receitas que fazem a peça em uma chamada (confira as entradas obrigatórias antes):");
  for (const tool of s.recipes) {
    const c = cards.find((x) => x.tool === tool);
    if (!c) continue;
    lines.push(`   - ${tool}: ${c.entrega}. Precisa de: ${c.entradas.obrigatorio.join(", ")}. Evitar: ${c.evitar.join("; ")}. Revisão: ${c.revisao.ferramenta} (${c.revisao.confere}).`);
  }
  if (args.kit) lines.push(`3. Kit de marca: kitPath "${args.kit}" em toda receita.`);
  else if (args.estilo) lines.push(`3. Estilo: kitPath "estilo:${args.estilo}" em toda receita (família de skills/_shared/estilos.json).`);
  else lines.push("3. Sem kit: pergunte se há kit-de-marca.json; se não houver, ofereça duas famílias de estilo (campo styles do jradb_find_skills) e use kitPath \"estilo:<id>\".");
  lines.push(`4. Se o pedido não disser, pergunte uma vez só: ${s.ask.join("; ")}.`);
  lines.push("5. Trabalhe em documento novo, nunca salve por cima nem feche sem salvar o trabalho da pessoa, e rode o portão de saída das skills antes de entregar.");
  return lines.join("\n");
}

/** Text of /comece-aqui: the agent calls jradb_explore and offers paths instead of a list of tools. */
export function startHereText(args: { pergunta?: string }): string {
  const lines: string[] = [];
  lines.push("Atalho /comece-aqui: a pessoa quer saber o que dá para fazer com o MCP da Adobe.");
  if (args.pergunta) {
    lines.push(`Ela disse: "${args.pergunta}".`);
    lines.push(`1. Chame jradb_explore { pergunta: "${args.pergunta.replace(/"/g, "'")}" } e mostre as 3 a 5 opções como pedidos prontos que ela pode copiar.`);
  } else {
    lines.push("1. Chame jradb_explore sem argumentos e faça só a pergunta que ele devolve (o que você tem em mãos?).");
  }
  lines.push("2. Mostre cada opção em uma linha: o que sai, o app e um pedido de exemplo. Nada de listar ferramentas.");
  lines.push("3. Quando ela escolher, carregue a skill indicada com jradb_get_skill e siga o atalho ou a receita da opção.");
  lines.push("4. Depois de entregar, chame jradb_explore { depois: \"<skill ou receita usada>\" } e ofereça uma linha \"com isso você também pode…\".");
  return lines.join("\n");
}

export function registerPromptShortcuts(server: McpServer): void {
  server.prompt(
    "comece-aqui",
    "Comece aqui: o que dá para fazer com o que você tem (fotos, vídeo, logo, texto, música, modelo 3D).",
    { pergunta: z.string().optional().describe("O que a pessoa tem ou quer, nas palavras dela.") },
    async (args) => ({ messages: [{ role: "user", content: { type: "text", text: startHereText(args) } }] })
  );
  for (const s of PROMPT_SHORTCUTS) {
    server.prompt(
      s.name,
      `${s.title}: ${s.description}`,
      {
        pedido: z.string().optional().describe("O que a pessoa quer, nas palavras dela."),
        estilo: z.string().optional().describe("Família de estilo (skills/_shared/estilos.json), ex. editorial, suico, neon-noturno."),
        kit: z.string().optional().describe("Caminho do kit-de-marca.json.")
      },
      async (args) => ({
        messages: [{ role: "user", content: { type: "text", text: shortcutText(s, args) } }]
      })
    );
  }
}
