---
name: motion-vocabulario
description: Glossário reverso de motion — a pessoa descreve o efeito com as palavras dela ("as letras aparecem uma por uma", "um círculo abre mostrando a próxima cena", "o número vai subindo") e esta skill dá o nome técnico, como fazer no After Effects (ferramenta ou efeito) e a skill que ensina. Use quando o pedido de animação descreve um efeito sem nome ou com nome errado.
entrega: "Nome técnico do efeito, como fazer no After e a skill a seguir"
pecas: "efeito de animação, transição, texto animado"
fornecer: "obrigatório: a descrição do efeito; opcional: vídeo ou link de referência"
exemplos: "Quero aquele efeito em que as letras vão aparecendo | Como chama quando a câmera entra devagar na foto? | Faz a palavra pular quando entra"
vizinhas: "motion-estilos (estilos já escolhidos); motion-direcao-de-arte (números do movimento)"
depois: "motion-direcao-de-arte"
---

# motion-vocabulario — do jeito que a pessoa fala para o nome do efeito

## 1. Como usar

1. Ouça as palavras da pessoa e ache a linha da tabela (seção 2). Se duas servem, ofereça as duas com uma frase cada.
2. Confirme com a pessoa usando o nome técnico e a descrição curta ("é o *push-in*: a câmera chega perto devagar,
   certo?"). Com vídeo de referência, use `craft-desconstrucao-referencia` antes.
3. Leve o nome para a skill indicada e pegue os números (duração, easing, overshoot) em `motion-direcao-de-arte`.
4. Uma peça usa poucos efeitos: se o pedido junta cinco, pergunte qual é o principal.

## 2. Glossário reverso

| A pessoa diz | Nome técnico | Como fazer no After | Skill |
|---|---|---|---|
| "as letras aparecem uma por uma, como digitando" | máquina de escrever (revelação por caractere) | `ae_add_text_animator` com opacidade por caractere, sem suavização | `motion-tipografia-cinetica` |
| "as palavras entram uma depois da outra" | escalonamento (stagger, cascata) | `ae_add_text_animator` por palavra ou atraso fixo entre camadas com `ae_set_keyframes` | `motion-tipografia-cinetica` |
| "a palavra pula quando entra", "quica" | overshoot, quique (bounce) | `ae_set_easing` com saída forte e passagem do valor final, ou expressão de quique em `ae_set_expression` | `motion-direcao-de-arte` |
| "tudo freia suave no fim" | ease out (desaceleração) | `ae_set_easing` | `motion-fundamentos` |
| "a palavra falada muda de cor", "estilo karaokê" | destaque da palavra ativa | `ae_word_captions` | `motion-legendas-dinamicas` |
| "palavras no ritmo da música e a câmera voando entre elas" | lyric video com tipografia cinética 3D | `ae_pop_words` | `motion-lyric-video` |
| "texto girando em volta, em anel" | anel de texto (text ring) | `ae_text_ring` | `motion-lyric-video` |
| "a imagem aparece dentro das letras" | track matte (texto como máscara) | `ae_modify_layer` com track matte | `motion-tipografia-cinetica` |
| "a letra vai sendo escrita à mão" | revelação de traço (write-on) | Trim Paths num traço que segue a letra, usado como máscara | `motion-lyric-video` |
| "o número vai subindo até o valor" | contador (number roll) | `ae_create_counter` | `motion-graficos-de-video` |
| "nome da pessoa no canto de baixo" | lower third (tarja de nome) | `ae_create_lower_third` | `motion-graficos-de-video` |
| "título grande que abre o vídeo" | cartela de título (title card) | `ae_create_title_card` | `motion-graficos-de-video` |
| "o logo aparece no fim" | revelação de logo (logo sting) | `ae_create_logo_reveal` | `motion-logo-e-vinheta` |
| "a linha se desenha sozinha" | desenho de traço (stroke reveal) | camada de forma com Trim Paths animado (`ae_create_shape_layer` + `ae_set_keyframes`) | `motion-logo-e-vinheta` |
| "o ícone se desenha e depois enche de cor" | traço para preenchimento (stroke to fill) | Trim Paths no traço e opacidade do preenchimento logo depois | `vetor-icones` |
| "uma forma vira outra" | morph de forma | `ae_morph_shapes` | `motion-continuidade` |
| "uma cor varre a tela e troca a cena" | wipe | `ae_create_transition` (wipe) | `motion-transicoes` |
| "um círculo abre mostrando a próxima cena" | íris (circle wipe) | `ae_create_transition` (circle) | `motion-transicoes` |
| "a tela escorrega para o lado" | push (slide) | `ae_create_transition` (push) | `motion-transicoes` |
| "zoom forte que vira a próxima cena" | transição de zoom (whip zoom) | `ae_create_transition` (zoom) | `motion-transicoes` |
| "a tela rasga como papel" | transição de papel rasgado | `ae_paper_transition` | `motion-transicoes` |
| "a câmera vai chegando perto devagar" | push-in (dolly in); em foto, Ken Burns | `ae_camera_transition` ou escala lenta | `motion-continuidade` |
| "a câmera passa de uma cena para outra sem corte" | viagem de câmera (camera move) | `ae_camera_transition` | `motion-continuidade` |
| "foto parada com profundidade" | paralaxe 2.5D | camadas separadas no Photoshop, posições em z e câmera | `motion-post-animado` |
| "zoom rápido na batida" | punch-in na batida | marcadores na batida (`ae_manage_markers`) e escala nos marcadores | `motion-direcao-de-arte` |
| "pulsa no ritmo", "respira" | pulso na batida | expressão que lê os marcadores (`ae_set_expression`) | `motion-lyric-video` |
| "balança sozinho, parece vivo" | wiggle (movimento aleatório) | `ae_set_expression` com wiggle de frequência e amplitude baixas | `motion-fundamentos` |
| "a tela treme no impacto" | camera shake | wiggle curto num nulo pai da câmera | `motion-direcao-de-arte` |
| "fica rodando sem emenda" | loop | `ae_set_expression` com loopOut | `motion-post-animado` |
| "parece feito à mão, quadro a quadro" | stop motion (tempo reduzido) | expressão posterizeTime (8 a 12 quadros por segundo) | `motion-estilos` |
| "acelera e depois fica em câmera lenta" | rampa de velocidade (speed ramp) | `ae_time_remap` | `motion-direcao-de-arte` |
| "rastro borrado do movimento" | motion blur | `ae_modify_layer` com motion blur na camada e na comp | `motion-fundamentos` |
| "a imagem falha, pisca colorida" | glitch (separação de canais) | efeitos de deslocamento em camada de ajuste (`ae_apply_effect`), poucos quadros | `motion-estilos` |
| "partículas flutuando no fundo" | partículas | CC Particle World (`ae_apply_effect`), sem plugin | `motion-estilos` |
| "esfera, cubo ou rosca 3D girando" | malha paramétrica 3D | nativa desde o AE 26.0; por script, `addParametricMesh` em `ae_execute_extendscript` | `motion-lyric-video` |

## 3. Cuidados

- O nome técnico é para você; com a pessoa, use o nome e a descrição juntos.
- Efeito da moda não substitui a ideia: se o efeito não ajuda a mensagem, diga e proponha um mais simples.
- Efeito que pisca rápido (glitch, flash) pede cuidado com fotossensibilidade: no máximo 3 flashes por segundo.

## 4. Portão

```
[ ] O efeito tem nome técnico e a pessoa confirmou que é esse
[ ] A skill indicada foi carregada antes de animar
[ ] Números do movimento vieram de motion-direcao-de-arte
```
