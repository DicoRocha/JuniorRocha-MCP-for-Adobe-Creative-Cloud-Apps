# Molde de receita-cartão

Toda receita do MCP (ferramenta `*_recipe_*`, as cinco receitas de motion do After (lower third, título, contador, logo e transição) e `pr_assemble_reel`) tem um cartão em
`receitas.json`. O `jradb_find_skills` mostra até três cartões que combinam com o pedido (campo `recipes`), como opção de
fazer em uma chamada; as skills continuam vindo primeiro.

| Campo | O que vai | Exemplo |
|---|---|---|
| `tool` | nome exato da ferramenta | `ae_create_lower_third` |
| `app` | photoshop, illustrator, indesign, lightroom, after-effects ou premiere | `after-effects` |
| `nome` | nome curto, nas palavras da pessoa | Lower third |
| `entrega` | uma frase com o resultado visível | Nome e cargo entram, ficam e saem |
| `pecas` | peças em que ela serve, separadas por vírgula (pesa na busca) | gráfico de vídeo |
| `look` | valores exatos: cores por uso, fontes, margens, tamanhos | `{"fundo": "cor de superfície da marca"}` |
| `motion` | só em motion: tempos, easing, ordem de entrada | `{"entrada": "0,4 s, easing forte"}` |
| `entradas.obrigatorio` | o que a pessoa precisa fornecer (nunca vazio) | `["nome", "cargo"]` |
| `entradas.opcional` | o que melhora o resultado | `["kit de marca"]` |
| `evitar` | erros que a receita não pode cometer | `["texto saindo da área segura"]` |
| `revisao.ferramenta` | ferramenta que confere o resultado (precisa existir) | `ae_audit_motion` |
| `revisao.confere` | o que ela olha | último quadro parado |

Regras:

- Receita nova sem cartão quebra `tests/unit/recipe-cards.test.ts`.
- Escreva os valores do `look` como números e usos, não como adjetivo ("margem de 64 px", não "margem generosa").
- Nada de imitar marca real: o look descreve uma família de estilo (`estilos.json`), não uma empresa.
