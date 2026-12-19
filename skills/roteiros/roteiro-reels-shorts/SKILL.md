---
name: roteiro-reels-shorts
description: Escrever roteiro de vídeo curto vertical (Reels, Shorts, TikTok, 15–60 s) — gancho, estrutura, orçamento de palavras, texto na tela, lista de planos e de B-roll, CTA e variações de gancho para teste, entregue em arquivo pronto para gravar e editar. Use antes de gravar ou editar qualquer vídeo curto.
entrega: "Roteiro de vídeo curto vertical com gancho, texto na tela e planos"
pecas: "reels, Shorts, TikTok"
fornecer: "obrigatório: tema e duração"
exemplos: "Escreve um reels de 30 s | Roteiro para o TikTok do produto"
vizinhas: "roteiro-ugc (criador); roteiro-anuncio-video (anúncio pago)"
depois: "video-reels"
---

# roteiro-reels-shorts — roteiro de vídeo curto

## 1. Antes de escrever

Pergunte só o que faltar: objetivo (alcance, lead, venda, agendamento), público e o que ele
já sabe, mensagem única, oferta/CTA, duração (15, 30, 45, 60 s), quem fala (rosto na câmera,
locução, só texto), tom, restrições do segmento.

## 2. Orçamento

- Fala: **~2,5 palavras por segundo** (30 s ≈ 75 palavras, já com pausas).
- Texto na tela: ≤ 7 palavras por vez; legenda acompanha a fala.
- Primeiro corte e mudança visual até **2 s**.

## 3. Estrutura

| Tempo (30 s) | Bloco | O que entra |
|---|---|---|
| 0–2 s | **Gancho** | Uma frase + palavra-chave grande na tela + mudança visual |
| 2–6 s | Promessa | O que a pessoa ganha assistindo |
| 6–24 s | Corpo | 3 pontos **ou** demonstração **ou** mini-história (problema → virada → resultado) |
| 24–27 s | Prova | Número, resultado, depoimento real, demonstração |
| 27–30 s | CTA | Uma ação, dita e escrita |

Ganchos (escolha um por versão): afirmação ousada · pergunta que dói · lacuna de curiosidade
· prova primeiro (resultado antes da explicação) · quebra de padrão · "pare de fazer X".

## 4. Formato de entrega

Arquivo `00_briefing/roteiros/<peca>_roteiro_v01.md` com:

```markdown
# <Título> — <duração> — <canal>
Objetivo · Público · Mensagem · CTA

| Tempo | Imagem (o que se vê) | Fala / áudio | Texto na tela |
|---|---|---|---|
| 0–2 s | close, câmera na mão | "…" | PALAVRA-CHAVE |
| … | | | |

## Variações de gancho (para teste)
1. … 2. … 3. …

## Lista de planos (gravação)
## Lista de B-roll (mostra o resultado, não ilustração genérica)
## Assets (logo, telas, fotos) e o que vem de IA externa (prompt em conhecimento/10)
## Legenda: palavras-chave em destaque
```

Escreva 3–5 ganchos para o mesmo corpo: é o que se testa em anúncio.

## 5. Regras

- Uma ideia por vídeo. Falar como o público fala; cortar adjetivo vazio.
- B-roll a cada 2–3 s de fala, 0,8–1,5 s cada, mostrando o produto/resultado real.
- Reengajar a cada 3–5 s (zoom, texto animado, mudança de ângulo) — sem repetir o mesmo recurso seguido.
- Nada de promessa, número ou depoimento inventado; segmento regulado → sem promessa de resultado.
- Ritmo pelo público: clínica, B2B e luxo pedem cadência mais calma.

## 6. Próximo passo

Gravado o material → `video-fala-limpa` (cortes) → legendas, música e cor (skills de vídeo
seguintes). Material gerado por IA → prompt pelas regras de `docs/conhecimento/10`.

## 7. Portão

```
[ ] Gancho em ≤ 2 s, com palavra-chave na tela
[ ] Palavras ÷ 2,5 ≈ duração-alvo
[ ] Cada linha tem imagem, fala e texto na tela
[ ] Um CTA, dito e escrito
[ ] 3–5 variações de gancho; listas de planos e B-roll
```

## Antes do roteiro: a história (18/11/2026)

Fonte: skills do projeto aberto HyperFrames (heygen-com/hyperframes, Apache 2.0), adaptado ao nosso fluxo.

- **Uma coisa só:** o que é, em uma linha ("agora você consegue…"), e o que a pessoa deve lembrar depois,
  nas palavras dela. Uma pessoa fazendo uma tarefa real, do momento em que precisa até o resultado; um
  dado real (um arquivo, uma frase, um número) atravessa o vídeo.
- **Três caminhos, depois um:** proponha três linhas de história diferentes, com a sua recomendação.
  No modo "validar cada etapa", pare uma vez para a pessoa escolher; no automático, siga a recomendada
  e cite as outras duas em uma linha.
- Cada caminho diz o seu som em uma linha (clima e andamento da trilha, onde ela muda, quais ações têm efeito).
