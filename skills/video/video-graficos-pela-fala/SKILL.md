---
name: video-graficos-pela-fala
description: Colocar gráficos no vídeo de fala no tempo do que é dito — números viram contador, listas viram lista, escolhas viram tela dividida, opiniões viram citação, nomes viram lower third e chamadas viram botão. Plano obrigatório antes de montar. Use em vídeo de criador, aula, podcast em vídeo, depoimento e reels com fala.
entrega: "Plano de gráficos por fala revisado e gráficos colocados no Premiere"
pecas: "gráficos sobre fala, lower third, contador, lista, chamada"
fornecer: "obrigatório: vídeo com fala transcrito; opcional: cor de destaque da marca"
exemplos: "Coloca gráficos quando ele fala os números | Põe o nome dela quando aparece | Grafismo no vídeo do podcast"
vizinhas: "motion-graficos-de-video (gráfico feito sob medida no After); video-legendas-e-som (legenda)"
depois: "qa-revisao-video"
---

# video-graficos-pela-fala — o gráfico nasce da frase

Antes: `video-fala-limpa` (cortes), transcrição (`pr_native_transcript` transcribe, ou `media_transcribe`).
Junto: `video-legendas-e-som` (as legendas definem onde os gráficos não podem ficar).
Depois: `qa-revisao-video`.

## 1. Regra de ouro: plano antes de montar

Nada vai para a timeline sem a pessoa ver o plano. `pr_plan_graphics` sem `apply` devolve a lista:
tempo, tipo, texto, posição e o motivo. Mostre a lista em tabela curta e pergunte só o que mudar.

| Fala | Gráfico | Campo |
|---|---|---|
| número com unidade ("30%", "R$ 2 mil", "3 anos") | contador que conta até o número | Valor, Rotulo |
| "primeiro… segundo…", "três dicas" | lista com até 4 itens | Titulo, Item 1–4 |
| "X ou Y?", "versus" | tela dividida em tela cheia | Opcao A, Opcao B |
| "eu acho", "o segredo é", "a verdade é" | citação | Citacao |
| "meu nome é", nome próprio | lower third | Nome, Funcao |
| "segue", "comenta", "link na bio" | botão de chamada | Chamada |

## 2. Ritmo e lugar (já aplicados pelo plano)

- Um gráfico a cada **5 a 8 s no horizontal** e **3 a 5 s no vertical**. Mais que isso cansa.
- **1,5 s de respiro** depois de um gráfico de tela cheia (escolha dividida).
- Nunca dois ao mesmo tempo. Prioridade quando colidem: chamada > nome > número > lista > escolha > citação.
- Fora do rosto e acima da legenda: no vertical os gráficos vão ao topo (14–18 % da altura) e o lower third
  fica acima da faixa da legenda (≤ 62 %); no horizontal vão para o lado livre do rosto (`face`).

## 3. Textos curtos

Corte cada texto para **2 a 5 palavras** (lista: até 5 por item; citação: até 12, o plano quebra as linhas).
O rótulo do número explica o número ("das vendas", "de economia"). Se a frase não cabe em poucas palavras,
ela não pede gráfico.

## 4. Montar

1. Templates: na primeira vez, `ae_build_graphics_templates` (After aberto, projeto vazio) gera os 12 .mogrt
   (6 tipos × horizontal e vertical) com a fonte e o destaque da marca. Depois disso não precisa repetir.
2. `pr_plan_graphics` com `clipName` (ou `wordsPath`), `orientation`, `face`, `captions` e
   `offsetSeconds` (onde o clipe começa na timeline).
3. Revisar o plano com a pessoa. Mudou algo? Passe a lista editada em `items`.
4. `apply: true` com `videoTrackIndex` acima do vídeo e abaixo da legenda, e `accent` da marca.
5. Conferir 3 momentos com `pr_export_frame_or_sequence` (frame) e rodar `pr_audit_timeline`.

## 5. Evitar

- Gráfico em toda frase com número ("2 minutos", "1 vez" não pedem contador).
- Texto do gráfico repetindo a legenda palavra por palavra.
- Lower third em quem já foi apresentado no mesmo vídeo.
- Gráfico em cima do rosto ou do produto que está sendo mostrado.

## 6. Portão de saída

```
[ ] Transcrição conferida (nomes e números certos)
[ ] Plano mostrado e aprovado antes do apply
[ ] Espaçamento: 5–8 s horizontal / 3–5 s vertical, 1,5 s após tela cheia
[ ] Nenhum gráfico sobre rosto ou legenda (3 frames conferidos)
[ ] Textos com 2–5 palavras, cor de destaque da marca
```
