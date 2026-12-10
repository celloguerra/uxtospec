# UXtoSpec: instruções para agentes

Este projeto segue o método UXtoSpec: um processo de UX guiado por evidências que termina numa especificação de software rastreável. Siga a constituição (`.uxtospec/constitution.md`) em todo o trabalho.

> Arquivo do método: é substituído quando o UXtoSpec é atualizado.

## Onde está cada coisa

| Caminho | O que é |
| --- | --- |
| `.uxtospec/config.yaml` | Configuração do projeto: terreno, escopo, tipo, destino da spec, fontes ativas |
| `cycles/<cycle>/cycle.yaml` | A demanda atual: tipo, trilha, etapas ativas, fatias, status |
| `discover/` | Descoberta: briefing, inventário, fontes (`sources/<fonte>/raw/` e `processed/`), divergências, relatório |
| `define/` | Problemas (P), princípios de experiência (XP), mapa de processos (FL) |
| `prototype/app/` | O app de protótipo, com uma pasta por fatia |
| `specify/<capability>/` | Spec canônica e registro de comportamento |
| `decisions/` | Decisões no formato MADR (DEC-NNNN) |

Antes de começar qualquer tarefa, leia o `config.yaml` e o `cycle.yaml` do ciclo ativo (`status: active`). Rode só as etapas listadas em `stages`.

## Regras

- **Nunca escreva em `raw/`.** Material bruto entra só pela CLI (`uxtospec import`). Se precisar de um arquivo no `raw/`, peça à pessoa.
- **Nunca leia `.uxtospec/local/`.** Ali fica a chave que liga códigos de participante a pessoas reais.
- **Anonimize.** No processado, pessoas viram papéis e códigos (`U-04`, `S-02`). Nenhum nome real.
- **Cite a origem.** Cada item processado é um título com ID (`### F-INT-012 — …`) e uma linha `Origem:` com o caminho relativo ao projeto e o trecho, ou com os IDs de origem.
- **IDs são imutáveis.** Nunca renumere nem reaproveite um ID. Item descartado recebe `Status: deprecated` e continua no arquivo. Para criar um ID, use `uxtospec next-id <prefixo>` (ex.: `F-INT`, `P`, `R`), nunca conte à mão.
- **Confira a cadeia.** Depois de criar ou mudar itens, rode `uxtospec check` e corrija os erros antes de entregar. Avisos você mostra à pessoa.
- **Se o comando `uxtospec` não existir** no terminal, use `npx uxtospec …` e sugira à pessoa `npm install -g uxtospec`.
- **Sem evidência, pergunte.** Lacuna vira `Q-NN`; suposição vira `H-NN`, com o que precisaria ser verdade e como verificar.
- **Não decida pela pessoa.** Escopo, priorização, fatiamento, base visual e aprovação de fatia são decisões humanas. Proponha opções; registre a decisão em `decisions/` só depois do aceite.
- **Caminhos são contrato.** Não renomeie nem mova pastas do método.
- **Idioma.** Nomes de pastas, arquivos, slugs e IDs em inglês (kebab-case). Conteúdo no idioma do projeto (`language` no `config.yaml`).
