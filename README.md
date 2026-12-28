# PETAL & CRUMB

Simulador de confeitaria em 3D, em primeira pessoa, para celular na vertical (também roda no navegador do computador). BETA 2.0, criado por Franciomar Silva.

## Como jogar

- **Deslize para os lados** para trocar de bancada: preparo e forno à esquerda, bolo no centro, modelagem à direita. Deslize para cima ou para baixo para ver prateleiras, forno, gaveta e geladeira.
- **Arraste e toque** nos utensílios e ingredientes. O que brilha é o próximo passo.
- **Toque no livro** para escolher receita, modo, idioma (PT, ES, EN) e qualidade gráfica.
- **HISTÓRIA** libera receitas e utensílios da Antiguidade até hoje. **CRIADOR** começa com tudo liberado.
- Forno, resfriamento e secagem correm em tempo real, mesmo com o jogo fechado. Uma conquista libera o salto no tempo.

## Rodar

Não há build: são módulos ES com Three.js incluído em `vendor/`. Precisa de um servidor HTTP.

    node tools/serve.mjs 4685

Abra `http://127.0.0.1:4685/`. Parâmetros úteis: `?debug`, `?q=low|medium|high`, `?lang=pt|es|en`, `?nosave`.

Conferência dos módulos, textos e receitas: `node tools/check.mjs`.
