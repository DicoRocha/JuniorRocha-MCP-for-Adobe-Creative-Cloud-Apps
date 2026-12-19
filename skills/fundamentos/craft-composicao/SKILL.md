---
name: craft-composicao
description: Fundamentos de composição para qualquer peça (post, anúncio, flyer, slide, quadro de vídeo, página) — ordem das decisões, hierarquia, grade e escala de espaçamento, tipografia e cor essenciais, sinais de amadorismo e portão. Use antes de diagramar qualquer coisa.
entrega: "Hierarquia, grade e espaçamento decididos antes de compor"
pecas: "qualquer peça"
fornecer: "obrigatório: conteúdo e formato"
exemplos: "Organiza melhor essa arte | Monta a composição do anúncio"
vizinhas: "craft-tipografia (texto); craft-cor (paleta)"
depois: "craft-tipografia; qa-revisao-visual"
---

# craft-composicao — hierarquia, grade, tipo e cor

## 1. Decida antes de abrir o app

1. **Uma mensagem** (o que a pessoa entende em 2 s). Duas mensagens = duas peças.
2. **Um ponto focal** que carrega a mensagem (foto, número, título).
3. **Uma ação** (CTA).
4. **Formato e zona segura** do destino (`craft-formatos`).
5. **Sistema:** grade, escala de espaçamento, escala de tipo, paleta. Só então posicione.

## 2. Hierarquia

- **3-2-1:** até 3 elementos disputando atenção (título, imagem, CTA), 2 de apoio, 1 cor de destaque.
- Diferencie níveis com **tamanho + peso + cor + posição**, não só tamanho.
- Título ≥ 1,6× o nível seguinte; peça de impacto 2,5–4×.
- Testes: **aperto de olhos** (desfocado, a hierarquia continua?) e **5 segundos** (o que é, de quem, o que fazer).

## 3. Grade e espaçamento

- Escala fechada: **4, 8, 12, 16, 24, 32, 48, 64, 96, 128**. Nada de 20, 28, 37.
- Posições e tamanhos múltiplos de 4 (melhor 8).
- Margem externa ≥ 5% do lado menor (7–10% em peça "respirável").
- Relacionados mais próximos entre si do que de qualquer outra coisa. Bloco interno 16–24,
  entre blocos 32–48, entre seções 64+.
- 30–50% de área livre em peça premium. Preencher tudo barateia.
- Uma borda dominante de alinhamento (quase sempre a esquerda), no máximo 2 eixos.

## 4. Composição

- Ponto focal numa interseção dos terços; assimetria equilibrada > tudo centralizado.
- Leitura em Z (pouco texto) ou F (texto denso); o CTA no fim do percurso.
- Rosto/produto "olha" para dentro da peça, na direção do texto.
- Não cortar topo de cabeça, mãos ou produto.
- Texto sobre foto: área calma, degradê de proteção (0 → 60% preto) ou faixa sólida.

**Gestalt (como o olho agrupa):**

| Princípio | Na peça |
|---|---|
| Proximidade | o que é do mesmo assunto fica perto; o espaço entre grupos é pelo menos o dobro do espaço dentro do grupo |
| Semelhança | mesma função, mesma aparência (todos os preços com o mesmo estilo) |
| Alinhamento e continuidade | elementos numa linha invisível comum; o olho segue a linha até o CTA |
| Figura e fundo | o assunto se separa do fundo por contraste de tom, não só de cor |
| Fechamento | uma forma incompleta pode ser lida inteira: use com intenção, nunca por corte acidental |

**Von Restorff (efeito de isolamento):** o que foge do padrão é lembrado. Só **um** elemento por peça
quebra o padrão (cor de destaque, tamanho, rotação); se dois quebram, nenhum se destaca.

## 5. Tipografia (essencial)

- ≤ 2 famílias, ≤ 3 pesos. Uma com personalidade (título) + uma neutra (corpo).
- Tela: 12, 14, 16, 20, 24, 32, 40, 56, 72, 96. Impresso: corpo 9–11 pt, legenda 7–8, mínimo 6.
  Vídeo 1080×1920: legenda 48–60 px, nada abaixo de 36.
- Entrelinha: display 1,0–1,1 · títulos 1,15–1,25 · corpo 1,4–1,5.
- Tracking: display grande −2% a −4%; caixa alta pequena +10% a +20%.
- 45–75 caracteres por linha; alinhar à esquerda; centralizar só até 3 linhas.
- Título quebrado por sentido; nunca uma palavra sozinha na última linha.

## 6. Cor (essencial)

- Neutros primeiro (fundo, superfície, borda, texto, texto secundário) + **uma** cor de destaque.
- **60-30-10:** fundo 60%, superfícies/texto 30%, destaque 10%.
- Contraste de texto ≥ 4,5:1 (≥ 3:1 para texto grande e ícones); confira o texto secundário
  contra a superfície onde ele está.
- Impresso: CMYK com o perfil da gráfica, texto em K100 (ver `print-fundamentos`).
- Use o kit de marca quando existir; sem kit, proponha e diga que é proposta.

## 7. Consistência

Um raio por peça (+ pílula), no máximo 2 níveis de sombra, mesmos estilos em toda a série.

## 8. Sinais de amadorismo (rejeite)

Espaçamentos e raios sem sistema · tudo centralizado e do mesmo tamanho · texto encostado na
borda · linha longa demais · duas cores de destaque · texto sobre foto sem proteção · imagem
esticada ou pixelada · halo de recorte · logo sem respiro · quase-alinhamentos.

## 9. Portão

```
[ ] Mensagem, foco e CTA únicos
[ ] Espaçamentos da escala; nada quase alinhado
[ ] ≤ 2 famílias, ≤ 3 pesos, 1 destaque, contraste ≥ 4,5:1
[ ] Zona segura respeitada; sujeito sem cortes ruins
[ ] Conferido por prévia no app
```

## Boas práticas de composição (pesquisa, 18/11/2026) — conferir em toda peça

| Princípio | Regra prática |
|---|---|
| Hierarquia | Uma ordem de leitura só: título/mensagem → prova visual → marca ou CTA. Se tudo tem o mesmo peso, nada é lido |
| Uma ideia por peça | Na dúvida, tire um elemento; clareza vence complexidade |
| Contraste | O elemento de maior contraste é o primeiro visto: reserve-o para o que importa |
| Alinhamento | Elementos compartilham uma borda ou eixo; caixa "flutuando" e margem desigual denunciam amadorismo |
| Proximidade e repetição | O que é do mesmo grupo fica junto; cor, tipo e grade se repetem de peça em peça (modelo) |
| Espaço vazio | Margem e respiro são parte do layout, não sobra; micro (entrelinha, espaço entre letras) e macro (margens, blocos) |
| Terços e equilíbrio | Ponto de interesse nos cruzamentos dos terços; peso visual distribuído (simétrico ou compensado) |
| Imagem serve à mensagem | A imagem principal mostra o assunto (o problema, o produto, o resultado); retrato decorativo fica menor |
| Pessoa na peça | Olhar e gesto apontam para o texto; corte de corpo encostado na borda, ou dentro de forma |
