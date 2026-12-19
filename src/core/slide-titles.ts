/**
 * The "headline states the conclusion" rule for presentation slides: a title that only names the topic
 * ("Resultados", "Agenda", "Visão geral do mercado") makes the audience work out the point; a title that says it
 * ("As vendas cresceram 18% no trimestre") does not. Heuristic: a topic label is short and has no number, or is one
 * of the usual labels. Cover, section and closing slides are exempt.
 */
const TOPIC_LABELS = /^(agenda|pauta|sum[aá]rio|resultados?|vis[aã]o geral|introdu[cç][aã]o|contexto|conclus[aã]o|conclus[oõ]es|pr[oó]ximos passos|objetivos?|metodologia|dados|n[uú]meros|perguntas|d[uú]vidas|obrigad[oa]|sobre( n[oó]s)?|equipe|cronograma|or[cç]amento|an[aá]lise|resumo|overview|results?|summary|next steps)\b/i;

export function titleStatesConclusion(title: string): boolean {
  const t = title.trim().replace(/[.:!?]+$/, "");
  if (!t) return false;
  const words = t.split(/\s+/).filter(Boolean);
  if (TOPIC_LABELS.test(t) && words.length <= 4) return false;
  if (/\d/.test(t)) return true;
  return words.length >= 5;
}

export const EXEMPT_SLIDES = new Set(["capa", "secao", "fim", "citacao"]);

export function topicOnlyTitles(slides: Array<{ type?: string; title?: string }>): Array<{ slide: number; title: string }> {
  const out: Array<{ slide: number; title: string }> = [];
  slides.forEach((s, i) => {
    if (EXEMPT_SLIDES.has(s.type ?? "afirmacao")) return;
    if (!titleStatesConclusion(s.title ?? "")) out.push({ slide: i + 1, title: s.title ?? "" });
  });
  return out;
}
