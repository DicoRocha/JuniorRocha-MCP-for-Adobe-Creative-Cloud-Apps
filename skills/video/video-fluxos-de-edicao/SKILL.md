---
name: video-fluxos-de-edicao
description: Fluxos prontos de edição no Premiere a partir de material gravado — vídeo longo virando cortes curtos, primeiro corte montado pelo roteiro, podcast com troca de câmera por quem fala, cortina de antes e depois com fotos reais e marcadores na batida da música. Use quando a pessoa pedir um desses resultados ou tiver a gravação e quiser um primeiro corte rápido.
entrega: "Primeiro corte montado no Premiere (shorts, roteiro, podcast, antes/depois ou batida), conferido em quadros"
pecas: "cortes para reels/shorts, vídeo pelo roteiro, podcast, antes e depois, clipe na batida"
fornecer: "obrigatório: a gravação (ou as fotos de antes e depois); conforme o fluxo: roteiro, um arquivo de áudio por microfone, a música"
exemplos: "Tira 3 cortes curtos dessa live | Monta o vídeo seguindo esse roteiro | Faz a troca de câmera do podcast | Faz uma cortina de antes e depois com essas fotos | Marca as batidas da música"
vizinhas: "video-fala-limpa (limpar pausas e tropeços); video-reels (acabamento do vertical); video-graficos-pela-fala"
depois: "video-legendas-e-som"
---

# video-fluxos-de-edicao — primeiros cortes prontos

Cada fluxo planeja primeiro (sem mexer na timeline), mostra o plano à pessoa e só aplica com `apply: true`.
Antes de aplicar: `jradb_checkpoint({ app: "premiere", label: "antes-do-fluxo" })` e uma sequência
**vazia** (ou uma faixa livre). Depois de aplicar: quadros com `pr_export_frame_or_sequence` em cada emenda.

**Transcrição:** os três primeiros fluxos precisam das palavras com tempo. Use `pr_native_transcript`
(`transcribe`; nos testes em português usamos o idioma `pt-pt`). Se `media_transcribe`
responder `TRANSCRIBER_NOT_INSTALLED`, siga com a transcrição do Premiere.

## 1. Vídeo longo → cortes curtos (`pr_plan_shorts`)

1. Transcreva o clipe. `pr_plan_shorts({ clipName, minSeconds: 20, maxSeconds: 60, count: 5 })`.
2. Cada candidato traz início, fim, o gancho (primeira frase), o texto e os motivos da nota: pergunta,
   número ou palavra forte no começo, frase completa no fim, duração perto do alvo.
3. O plano **nunca** abre numa frase que depende da anterior ("e", "mas", "então", "isso") nem na chamada
   para ação. Mostre os 3 a 5 melhores e deixe a pessoa escolher.
4. Para cada escolhido: sequência vertical nova (`video-reels`), `pr_apply_cut_plan` com o trecho, depois
   `video-fala-limpa` para tirar pausas dentro dele.

Evitar: corte que termina no meio da ideia; gancho que só faz sentido com o vídeo inteiro.

## 2. Primeiro corte pelo roteiro (`pr_cut_from_script`)

1. Roteiro em texto, uma fala por linha. `[notas entre colchetes]` são ignoradas.
2. `takes`: os clipes gravados (só o nome usa a transcrição do Premiere; ou `wordsPath`/`words`).
3. Plano (`apply: false`): cada linha vai para o take em que foi dita mais completa; empate vai para o
   take **mais recente** (normalmente o melhor). `alternatives` diz quantas outras tentativas existem.
4. **Linhas faltando** vêm em `missing`, nunca remendadas com pedaços de outras frases. Quando a fala
   foi dita com muitas palavras improvisadas no meio, `closest` mostra onde ouvir. Pergunte à pessoa:
   regravar, ou ajustar o roteiro ao que foi dito.
5. `apply: true` numa sequência vazia: os trechos entram em ordem, colados, com áudio.

Conferido ao vivo (Premiere 27.0.1): 9 de 11 falas de 3 takes reais, 31,8 s, sem buraco nem silêncio
acima de 0,25 s nas emendas.

## 3. Podcast: troca de câmera por quem fala (`pr_podcast_switch`)

1. Câmeras empilhadas na sequência, uma por faixa de vídeo (V1, V2…), sincronizadas; plano aberto opcional
   em outra faixa (`wideTrackIndex`).
2. Um **arquivo de áudio por microfone** (o áudio isolado de cada pessoa) e `offsetSeconds` se o áudio não
   começa junto com a sequência.
3. Regras do plano: entra quem está 10 dB acima do próprio ruído e 6 dB acima dos outros; os dois ao mesmo
   tempo vão para o aberto (sem aberto, segura a câmera atual); silêncio segura a câmera; plano menor que
   `minShot` (2 s) é absorvido; o corte entra 0,2 s antes da fala.
4. `apply: true` corta todas as câmeras nos mesmos pontos e **desativa** (não apaga) as que não estão no
   ar. A pessoa ajusta reativando um clipe.

Conferido ao vivo com dois takes reais como câmeras e dois microfones montados da própria fala (com 10% de
vazamento): cortes a até 0,2 s de cada troca. Falta conferir com um podcast real de dois microfones.

## 4. Cortina de antes e depois (fotos reais)

Para foto tratada × original (retoque, cor, restauração). Sempre com **fotos reais** da pessoa; nunca
com desenho ou imagem gerada para teste. Para peça estática use `ps_recipe_before_after` no Photoshop.

1. As duas fotos com o **mesmo enquadramento** e, de preferência, a mesma resolução (prévia pequena ampliada
   fica mole ao lado da tratada). `pr_import_media` as duas.
2. Antes em V1, depois em V2, mesma duração (5 a 7 s); escala em `Movimento` para as duas cobrirem o quadro
   do mesmo jeito.
3. No **V2**, `pr_set_effect_params` em `Movimento` (`componentName: "AE.ADBE Motion"`), parâmetro
   "Corte à esquerda" (inglês: "Crop Left") com quadros-chave em segundos da sequência, por exemplo
   0 s → 100, 1,5 s → 50, 3,5 s → 50, 5 s → 0 (abre até a metade, segura, revela tudo). O Premiere 27
   tem o corte dentro de Movimento; o efeito "Cortar" virou "(legado)".
4. **Linha divisória:** importe uma barra branca de 6 × altura do quadro em V3 e anime `Posição` x junto
   com o corte: x = (borda esquerda da foto + largura da foto × corte/100) ÷ largura do quadro.
5. Confira três quadros: começo (só antes), meio (metade/metade com a linha), fim (só depois).

Conferido ao vivo com as fotos 54 (prévia e tratada) do autor. Sem linha divisória, a troca quase não
aparece quando as fotos são muito parecidas.

## 5. Marcadores na batida (`pr_manage_markers`)

1. `pr_manage_markers({ operation: "add", beatsFrom: "<música.wav>", every: 4, offsetSeconds, color })`
   detecta o andamento e marca a cada N batidas (4 = um compasso).
2. Corte ou troque de plano nos marcadores; nem todo marcador precisa de corte.
3. `operation: "removeAll"` limpa a sequência para marcar de novo.

Conferido ao vivo: 8 marcadores a 109,1 BPM, a cada 4 batidas.

## Portão de saída

- [ ] Plano mostrado antes de aplicar; o que faltou (linhas, cortes) dito à pessoa.
- [ ] Quadros conferidos em cada emenda ou troca; nenhum buraco preto ou mudo.
- [ ] Nada apagado: câmeras fora do ar ficam desativadas; o material original fica no projeto.
- [ ] Próximo passo: `video-fala-limpa` (pausas), `video-legendas-e-som`, `qa-revisao-video`.
