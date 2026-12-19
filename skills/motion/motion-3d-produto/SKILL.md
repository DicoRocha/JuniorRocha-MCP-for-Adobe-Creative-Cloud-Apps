---
name: motion-3d-produto
description: Cenas 3D no After Effects 2027 com o renderizador Advanced 3D — produto girando com luz de estúdio e reflexo de um ambiente 360, malhas nativas (esfera, cubo, cilindro, toro, cone, plano) com material, câmera em órbita, dolly, grua ou paralaxe. Use quando pedirem produto em 3D, embalagem girando, objeto 3D na vinheta, pedestal, vitrine 3D ou movimento de câmera em volta de algo.
entrega: "Comp 3D no After Effects com produto ou malhas, luzes, piso com sombra e câmera animada, conferida em quadros"
pecas: "produto girando, vitrine 3D, abertura com objeto 3D, pedestal, diorama, câmera em órbita"
fornecer: "obrigatório: o modelo do produto (FBX/GLB/glTF/OBJ) ou a forma básica desejada; opcional: arte do rótulo, imagem 360 do ambiente, cor do piso, cor da marca, duração; para paralaxe: fotos reais (paisagem, a pessoa recortada)"
exemplos: "Faz meu produto girar num estúdio | Põe meu rótulo nessa lata e anima | Paralaxe com a minha foto e o título passando atrás de mim | Coloca a garrafa num pedestal com luz de estúdio | Uma esfera de metal e um cubo de vidro na abertura | Câmera dando a volta no objeto"
vizinhas: "motion-logo-e-vinheta (assinatura no fim); motion-transicoes (câmera entre cenas); foto-produto (a foto do mesmo produto)"
depois: "motion-graficos-de-video (exportar para o Premiere); qa-revisao-video"
---

# motion-3d-produto — 3D nativo do After Effects 2027

Tudo aqui roda no próprio After Effects (renderizador **Advanced 3D**), sem Cinema 4D nem Blender.
Ferramentas: `ae_inspect_model` (confere o arquivo antes) e `ae_scene_3d` (cena, malhas, material, luz,
câmera). Uma operação por chamada; depois de cada uma, um quadro.

## 0. Antes de começar

1. **Modelo:** `ae_inspect_model({ filePath })`. Leia `warnings`:
   - mais de 500 mil triângulos ou texturas acima de 4096 px → peça um modelo mais leve (o After fica lento);
   - mais de uma animação no arquivo → o After usa a primeira e o script não troca; peça o arquivo só com a
     animação desejada;
   - tamanho acima de 50 unidades → o modelo está em centímetros: use `modelScale` (comece em 100 e confira).
2. **Ambiente 360:** uma imagem equirretangular (2:1) dá o reflexo e a luz suave. Sem imagem, a cena usa
   só as luzes de estúdio. Se precisar gerar, peça aprovação de custo e descreva um estúdio vazio, sem texto.
3. **Renderizador:** a ferramenta liga o Advanced 3D sozinha. Nunca troque a comp para 3D clássico depois
   de criar malhas ou modelos (no 27.0.1 isso derrubou o After Effects).

## 1. Produto girando no estúdio (receita principal)

1. `ae_scene_3d({ operation: "setup", newComp: true, compName, width: 1920, height: 1080, duration: 6,
   modelPath, modelScale, envImagePath, floor: true, floorColor, keyLight: true, camera: true })`.
2. Pedestal opcional: `operation: "mesh"`, `meshType: "cilindro"`, `material: { preset: "ceramica" }`,
   logo abaixo do produto.
3. `operation: "lighting"`, `preset: "estudio"` (chave quente, preenchimento frio, recorte por trás),
   `targetLayer` = o produto.
4. `operation: "camera"`, `rig: "orbita"`, `degrees: 90` a `180`, `seconds` = duração da comp.
5. Quadros em 0 s, no meio e no fim (`ae_render_queue` com uma área de trabalho curta, se a prévia demorar).

**Look:** fundo escuro e liso, piso que recebe sombra, reflexo do ambiente no produto, giro lento e
contínuo (90° a 180° em 6 s). **Evitar:** giro de 360° rápido (parece catálogo barato), luz só de frente
(produto chapado), piso com a mesma cor do produto.

## 2. Formas básicas com material

`operation: "mesh"` com `meshType` (esfera, cubo, cilindro, toro, cone, plano), `dimensions`
(`width`, `height`, `depth`, `radius`…), `bevel` (cubo e cilindro), `position`, `orientation` e
`material.preset`:

| preset | aparência | uso |
|---|---|---|
| metal | cromado, reflete o ambiente | logo de metal, esfera de destaque |
| plastico | liso, cor viva | brinquedo, ícone 3D |
| vidro-fosco | translúcido (opacidade da camada 55%) | cartão de vidro, frasco |
| ceramica | brilho suave | pedestal, vaso |
| borracha | fosco escuro | pneu, base |
| fosco | sem brilho | cenário, blocos |

`color` muda a cor; `roughness`, `metallic`, `emission` e `emissionIntensity` ajustam à mão.
Material de **modelo importado** não é editável por script: ajuste no After ou no arquivo.

## 3. Câmeras prontas (`operation: "camera"`)

- `orbita`: nulo "Pivo da orbita" no alvo, câmera filha, giro em Y. Para produto e vitrine.
- `dolly`: aproxima em linha reta. Para revelar detalhe.
- `grua`: sobe e olha para baixo. Para mostrar o conjunto.
- `paralaxe`: desliza de lado. Para diorama em camadas (camadas do Photoshop espaçadas em Z).

## 4. Iluminação (`operation: "lighting"`)

- `estudio`: três luzes, sombra da chave suave. Produto.
- `contraluz`: recorte forte por trás, frente escura. Silhueta, perfume, bebida.
- `janela`: luz lateral larga e quente. Cena de mesa, lifestyle.

## 6. FBX, rótulo da marca e animação do produto (ao vivo 19/12/2026, lata FBX)

1. `ae_inspect_model` lê **FBX binário**: unidade (`UnitScaleFactor`, cm na maioria), eixo, malhas,
   materiais e texturas. Material sem textura = cor lisa: rótulo precisa virar textura.
2. `ae_product_label({ modelPath: "lata.fbx", labelPath })` enrola a arte no corpo (a malha mais alta) em
   coordenadas cilíndricas e grava um GLB. Leia `suggestedPixels` **antes** de fazer a arte (lata: 2,07 : 1,
   4096 × 1983). O centro da arte fica de frente para a câmera (`front: "+z"`); a emenda fica atrás:
   repita o fundo nas bordas esquerda e direita para não aparecer corte.
3. `ae_scene_3d` setup com `modelPath` = o GLB, `modelHeight` (px ou fração da altura do quadro) e
   `onFloor: true`: o modelo nasce no tamanho certo, apoiado no piso. A escala de FBX/GLB/glTF vem do
   arquivo (`modelUnit`); OBJ não traz unidade.
4. `operation: "animate"`, `motions: ["entrada", "mostrar-rotulo"]` (cai com quique e gira até mostrar o
   rótulo de frente); `flutuar` e `girar` também existem.
5. `rig: "orbita"`, `startDegrees`, `degrees: 50`, `push: 0.2`: arco curto com aproximação. A câmera mira o
   centro visual do modelo (não a base).
6. Render opaco de 8 s levou 8 s no 27.0.1. Malha translúcida com bisel + luz de ambiente travou mais de 30 min.

**Evitar:** trocar o renderizador de uma comp com modelo (derrubou o After); material de modelo importado
por script (API só no 27.1 beta); PNG de prévia com céu transparente (a cena já põe um fundo de estúdio).

## 7. Paralaxe 2.5D com fotos (`ae_parallax_scene`)

Para foto real ou geração, nunca desenho. Planos de profundidade na frente de uma câmera:

1. **Separar a foto:** `ps_recipe_parallax_planes({ path, split: "ceu" | "sujeito" | "ceu-e-sujeito" })` →
   PNGs de céu (3000), terreno (1200) e sujeito (0). O céu cresce por baixo do horizonte com cópias
   desfocadas (o Preenchimento sensível ao conteúdo enche o horizonte de árvores ou recusa).
2. **Pessoa:** recorte em PNG (`ps_recipe_remove_background`), `fit: "altura"`, `height: 0.95`, `align: "base"`,
   `x` fora do centro (0,6 a 0,7) para o título ter onde passar.
3. **Texto:** título entre a pessoa e o fundo (`depth` 400 a 600) com `animation: "atravessar"`: passa por
   trás da pessoa. Assinatura com `fixo: true` (presa à tela): texto perto da câmera escorrega para fora.
4. `move: "empurrar-lateral"`, `amount: 0.6`, `focus` = a pessoa, `blur: 0.5`.
5. Leia `warnings`: plano ampliado acima de 115 % fica mole (paisagem de 1K vira 157 %: gere maior ou use
   o desfoque do foco a seu favor); texto fora da área segura.

## 5. Portão de saída

- [ ] Produto inteiro dentro do quadro em todos os quadros conferidos (início, meio, fim).
- [ ] Sombra no piso visível e ligada ao objeto (sem objeto flutuando).
- [ ] Reflexo do ambiente aparece no material de metal ou vidro.
- [ ] Movimento de câmera sem tranco no começo nem no fim.
- [ ] Texto e logo, se houver, legíveis sobre o fundo (`qa-revisao-video`).
- [ ] Paralaxe: nenhuma borda de plano aparece no primeiro e no último quadro; título passa atrás da pessoa.
