---
name: app-illustrator
description: Contrato do Illustrator no MCP — eixo Y para cima e artboardRect, pontos, cores, árvore de decisão das ferramentas ai_* (formas, Bézier, Pathfinder, degradê, amostras, pranchetas, alinhar), o que exige script livre (texto em caminho, tracking, ordem de empilhamento em grupo) e armadilhas (diálogo de salvar, SVG). Use ao desenhar selos, ícones, logos ou vetores no Illustrator.
entrega: "Regras e escolha das ferramentas ai_* para trabalhar no Illustrator sem erro"
pecas: "contrato do app"
fornecer: "obrigatório: Illustrator aberto; opcional: arquivo .ai"
exemplos: "Desenha esse ícone no Illustrator | Arruma as pranchetas do arquivo"
vizinhas: "app-photoshop (pixels); vetor-logo-e-selo (logo)"
depois: "vetor-logo-e-selo; vetor-icones"
---

# app-illustrator — contrato e decisões

Referências: `references/bezier-and-menus.md` (círculos, arcos, comandos de menu).

## 1. Contrato

| Item | Regra |
|---|---|
| Documento alvo | **Sempre `documentName`** (nome do arquivo aberto; caminho completo se dois tiverem o mesmo nome). A pessoa pode estar trabalhando em outro arquivo do mesmo programa: com mais de um aberto, comando sem nome é recusado (`DOCUMENT_REQUIRED`). O programa traz o alvo para a frente só durante o comando e devolve a frente ao documento que estava antes (regra do usuário, 27/11/2026) |
| Coordenadas de criação | pontos, **Y para cima**. Leia `artboardRect` [left, top, right, bottom] (no `ai_manage_document` create ou `ai_get_document_info`) e converta: `aiX = left + x`, `aiY = top − y` |
| Coordenadas de edição | `ai_find_objects` / `ai_modify_objects` usam x/y da prancheta, origem no topo, **Y para baixo** |
| Alvo | `uuids` de `ai_find_objects` (nomes podem repetir) |
| Cor | `"#RRGGBB"` |
| Salvar | `ai_manage_document` save com `filePath` cria a pasta e **nunca abre a janela "Salvar como"**; confere o caminho (`SAVE_PATH_MISMATCH`) |
| Título de documento novo | `title` em create (via DocumentPreset) |
| Organização | Camadas por função e grupos por sentido dentro delas; objeto sozinho fica solto. `ai_organize_objects` (plano) → `apply: true`. Skill `craft-organizacao-camadas` |
| PSD | Sempre **vinculado** (`placedItems`, sem `embed`). Incorporar só se a pessoa pedir ou o destino exigir, e então com camadas achatadas (`ai_recipe_pop_out embed: true` achata sozinho). |

## 2. Qual ferramenta

| Quero | Ferramenta |
|---|---|
| Revisar antes de entregar | `ai_preflight` (intent print/screen: imagem abaixo de 300 ppi, vínculo perdido, RGB em CMYK, branco em sobreposição, traço fino, texto pequeno ou estourado, ponto solto, objeto fora da prancheta, fontes e cores especiais). Sangria não é lida por script |
| Ler tudo de um objeto | `ai_inspect_objects` (caixa visível × geométrica, preenchimento/traço com cor, degradê e padrão, trechos de fonte do texto, texto estourado, ppi da imagem) |
| Trocar texto sem perder o estilo | `ai_replace_text` (versões em outro idioma, preço, data; cada troca herda o estilo do 1º caractere trocado) |
| Trocar uma fonte no documento todo | `ai_replace_font` (só os trechos daquela fonte; os outros do mesmo texto ficam) |
| Mudar muitos objetos de uma vez | `ai_modify_matching` (where: cor, fonte, texto, traço fino… → set; `dryRun` só conta). Buscar por estilo: `ai_find_objects` fillColor/fontFamily/textContains |
| Pranchetas | `ai_manage_artboards`: list, presets, add por preset ("instagram post 3:4", "a4"…), duplicate com arte, resize com `scaleContent`, fitToArt, move várias, rename. Novo formato de uma arte: duplicate → resize preset + scaleContent → ajustar à mão o que pedir |
| Limpar caminho tremido | `ai_cleanup_path` (simplify com `tolerance` ≈ tamanho do tremido; smooth só suaviza). Duplique antes se precisar do original |
| Exportar | `ai_export_assets`: svg, png, jpg, webp, tiff, psd (camadas), pdf (`pdfPreset` "[High Quality Print]", "[PDF/X-4:2008]"), eps, dxf, dwg; `uuids` exporta só aqueles objetos recortados. PDF/EPS pedem o documento salvo como .ai antes |
| Formas | `ai_create_shape` (rectangle, ellipse, polygon, star) |
| Curvas | `ai_create_bezier_path` (handles `leftDirection`/`rightDirection`; ponta aberta com `closed: false`) |
| Texto | `ai_create_text` (`createOutlines` para versão final) |
| Combinar | `ai_pathfinder` (unite, minusFront → anel = círculo − círculo menor) |
| Degradê | `ai_apply_gradient` (linear/radial, paradas com offset) |
| Amostras | `ai_swatches` add |
| Efeitos vivos | `ai_apply_live_effect` (sombra, brilho, desfoque, arredondar, transformar…) |
| Estilo gráfico | `ai_graphic_style` |
| Editar | `ai_modify_objects` (posição, moveBy, escala, cor, traço, nome, ordem, camada) |
| Alinhar | `ai_align_distribute` (relativeTo artboard para centralizar) |
| Pranchetas | `ai_manage_artboards` (add com rect, setActive) |
| Out of bounds / pop-out (receita) | `ai_recipe_pop_out` (Photoshop só recorta e salva PNG transparente com trim; no Illustrator: grupos de recorte, a forma é a própria máscara e recebe cor/contorno depois de mascarar; ver `foto-recorte-e-composicao` 1b) |
| Pacote de marca inteiro (receita) | `ai_recipe_logo_package` (cópia do .ai; versões cor/negativa/mono, avatar, favicon e folha de uso como pranchetas; SVG, PNG 512/1024/2048, web, PDF; folha de contato) |
| Camadas | `ai_manage_layers` |
| Ver | `ai_get_artboard_preview` (prancheta ativa; `transparency: false` para ver sobre branco) |
| Exportar | `ai_export_assets` (svg via Export for Screens com `artboardIndex`; png/jpg da prancheta ativa) |
| Variações por planilha (etiquetas, selos, cards, crachás) | `ai_batch_variants` (itens nomeados = colunas: texto, imagem vinculada encaixada na moldura original, `#RRGGBB` em caminho, hide/show; o modelo volta ao original) |
| Tirar a identidade de um arquivo (cores, fontes, tamanhos, cantos, traços) | `ai_extract_tokens` (formatos json, css, tailwind ou kit para o `kitPath` das receitas) |
| Página de guia de estilo dentro do .ai | `ai_style_guide` (desenha numa camada que não imprime: paleta com HEX/RGB/CMYK, fontes, contraste) |
| Conferir contraste das cores | `ai_check_contrast` (pares de cores ou o documento; WCAG AA/AAA para texto normal e grande) |
| Achar texto de exemplo e grafia diferente | `ai_check_text` (lorem ipsum, "Título aqui", XXX, a mesma palavra escrita de dois jeitos) |
| Ver se o logo aguenta tamanho pequeno | `ai_logo_stress_test` (documento novo com 16/32/64 px: original, uma cor e invertido; PNG 1x e 4x) |
| Marcas de corte e sobreposição do preto | `ai_prepress` (cropMarks numa camada própria com a amostra Registro; overprintBlack) |
| Símbolos | `ai_symbols` (list, place, replace, create, expand) |
| Imagens vinculadas | `ai_links` (list com caminho e se falta, relink, embed) |
| Trazer um SVG | `ai_import_svg` (entra como grupo editável) |
| Rampa de tons de uma cor | `ai_color_ramp` (claros e escuros em passos, opção de criar amostras) |
| Ilustração isométrica (receita) | `ai_recipe_isometric` (aplica a matriz de topo/esquerda/direita a objetos escolhidos) |
| Gráfico vetorial editável (receita) | `ai_recipe_chart` (barras, barras deitadas, linha, rosca; cores do kit) |
| Família de ícones na grade (receita) | `ai_recipe_icon_grid` (grade numa camada travada que não imprime e auditoria de traço, ponta e junção) |
| Levar ao After Effects animável | camadas nomeadas, uma por parte → salvar .ai → `ae_import_vector_as_shapes` |

## 3. Script livre (`ai_execute_extendscript`, ES3)

Ternário encadeado só com parênteses (`a ? x : (b ? y : z)`): sem eles o ExtendScript avalia errado.

| Tarefa | Trecho |
|---|---|
| Texto em círculo | `var c = layer.pathItems.ellipse(top, left, d, d); var t = layer.textFrames.pathText(c); t.contents = "…";` centralizar girando o texto (`t.rotate(ang)`) |
| Tracking, alinhamento | `tf.textRange.characterAttributes.tracking = 160` · `paragraphs[i].paragraphAttributes.justification = Justification.CENTER` |
| Ponta arredondada | `path.strokeCap = StrokeCap.ROUNDENDCAP` |
| Agrupar e duplicar versão | `layer.groupItems.add()` + `item.move(grupo, ElementPlacement.PLACEATBEGINNING)` + `grupo.duplicate()` + `translate` |
| Ordem dentro do grupo | `item.zOrder(ZOrderMethod.SENDTOBACK)` (mover para dentro de um grupo inverte a ordem) |

## 4. Armadilhas

- **Revisão por script (29/11/2026):** sangria e perfil de cor do documento não são legíveis; "texto estourado"
  compara a última linha visível com o fim do texto (texto de área e em caminho). Na busca por `fillColor`, um texto
  com cores misturadas responde pela cor do texto inteiro (a do 1º caractere).
- `ai_cleanup_path` simplify não reduz nada quando o tremido é maior que `tolerance` (a resposta traz `hint`).

- **Documento alvo (27/11/2026):** no script livre pegue o documento pelo nome (`app.documents.getByName("Post.ai")`), nunca por
  `app.activeDocument` — com mais de um aberto o script é recusado. Ou passe `documentName` ao script: ele roda
  com esse documento na frente e a frente volta ao anterior no fim.
- Comandos de menu (`executeMenuCommand`: Pathfinder, desmarcar, agrupar) e `app.selection` só agem no
  documento da frente: rode-os dentro de uma ferramenta/script com `documentName`, nunca soltos.

- Sinal de Y errado → desenho fora da prancheta. Sempre leia o `artboardRect`.
- Família de ícones: uma prancheta por ícone (mesmo tamanho), traço único (9 pt em 240 pt), pontas e cantos
  redondos; confira tudo junto numa prancheta temporária `_overview` com fundo escuro e apague depois.
- PNG para o Photoshop: `ai_export_assets` png com `artboardIndex` e `scale: 400`.
- `pathfinder` devolve grupo; o degradê aplicado ao grupo funciona.
- Fonte convertida em contorno não edita mais: guarde a versão em texto numa camada oculta.
- Export SVG antigo (`exportFile`) renomeava o documento para .svg e travava o app — a ferramenta usa Export for Screens.

- **Canvas largo (ao vivo 24/11/2026):** documento criado por script com mais de ~16 383 pt de largura
  (`DocumentPreset.width = 20000`) abre no canvas largo; 10 000 px não basta. Nele `doc.scaleFactor` = 10 e o
  DOM mede tudo dividido por 10 (prancheta de 1080 pt = 108 unidades); Exportar para telas a 100 % continua
  dando PNG no tamanho real.

- **Pathfinder por script (25/11/2026):** antes de `executeMenuCommand`, limpe e defina a seleção inteira:
  `app.executeMenuCommand("deselectall"); doc.selection = [itens]`. Um objeto que ficou selecionado (a moldura)
  entrou no "menos frente" como objeto de trás e o resultado foi a moldura vazada. Retângulo arredondado:
  `layer.pathItems.roundedRectangle(top, left, w, h, r, r)`; depois de `expandStyle` o resultado pode vir num
  grupo de um item só: tire do grupo para usar como máscara de recorte.
- **Janela com foto e vazamento:** grupo de recorte [caminho da janela + foto] e, por cima, grupo de recorte
  [limite da área que pode vazar + PSD recortado vinculado]. **Sem desfoque na foto** (halo em volta do recorte).
  Cantos todos arredondados: monte o contorno com os pontos e alças calculados (filete por vértice;
  no Illustrator `leftDirection` = entrada, `rightDirection` = saída). Efeito vivo num item dentro de grupo de
  recorte infla `left/top` (bounds visíveis): alinhe por `geometricBounds`.
- **Perfil de largura do traço** (`strokeWidthProfile`): existe, mas recusa qualquer valor. Para traço de pincel
  largo → fino desenhe o contorno como forma.

## 5. Portão

```
[ ] Prévia de cada prancheta conferida
[ ] Versões (claro/escuro) em pranchetas separadas
[ ] .ai salvo no caminho certo; PNG/SVG exportados
```

## Regras de 18/11/2026

- Nenhum diálogo pode aparecer para a pessoa: não use `createFromFile` com .ai/PDF (abre "objetos PDF
  reinterpretados"); use PNG/SVG ou duplique de um documento aberto. A ponte suprime alertas em todo comando.
- Carrossel: um `.ai` com uma prancheta por slide; o Illustrator respondeu em 1–2 s por slide (Photoshop
  40–60 s) — prefira-o quando a peça é quase toda vetor.
- Texto em forma: linha de base = centro da forma + metade da altura da maiúscula ("H" contornado).
- **Exportar pranchetas:** `ai_export_artboards` usa o Exportar para telas — todas as pranchetas (ou um
  intervalo) numa chamada, um arquivo por prancheta com o nome dela (PNG, JPG, SVG ou PDF; `scale` 200 = @2x).

## Correções e ferramentas de 18/11/2026 (sem teste ao vivo ainda)

- `ai_get_artboard_preview` aceita `artboardIndex` (base 0) e devolve o nome da prancheta (B36).
- `ai_center_text_in_shape` (`textName`/`textUuid` + `shapeName`/`shapeUuid`): centra o texto vivo na forma pela
  altura da maiúscula; devolve o espaço em cada lado em pontos; `offsetY` para o ajuste óptico.
