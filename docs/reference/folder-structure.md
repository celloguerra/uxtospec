# UX to Spec — Estrutura de pastas

Dec 10, 2026 · @Marcelo Guerra

## Princípios da estrutura

A estrutura de pastas do UX to Spec é em inglês desde a primeira versão, e as etapas usam os verbos do Double Diamond: `discover`, `define`, `prototype`, `validate`, `specify`. O conteúdo dos arquivos fica em português por enquanto.

- **Caminhos são permanentes.** Achados, fontes e specs se referenciam por caminho. Renomear uma pasta quebra a rastreabilidade de todos os projetos que já usam o método.
- **Uma pasta por etapa, na ordem do método.** Cada etapa termina num documento de saída que alimenta a próxima.
- **Bruto fica local, processado sobe.** Todo material de origem tem uma pasta `raw/` (fora do Git) e uma `processed/` (markdown anonimizado, versionado).
- **A estrutura nasce com o trabalho.** As pastas de fatias (`slices/`) e de fontes só são criadas quando há material para elas.
- **Vocabulário consagrado de UX.** Os nomes seguem os termos usados mundialmente (Double Diamond, HEART, How Might We, think-aloud).

## Árvore completa

Esta é a estrutura de um projeto que aplica o método. As seis pastas de fonte têm o mesmo conteúdo de `code/`, e `<slice>` se repete para cada fatia prototipada.

```
<project>/
├── discover/
│   ├── briefing.md
│   ├── system-inventory.md
│   ├── sources/
│   │   ├── code/
│   │   │   ├── INSTRUCTIONS.md
│   │   │   ├── raw/
│   │   │   └── processed/
│   │   ├── documentation/
│   │   ├── user-interviews/
│   │   ├── support-tickets/
│   │   ├── heuristic-evaluation/
│   │   └── usage-data/
│   ├── divergence-map.md
│   └── discovery-report.md
├── define/
│   ├── problem-statements.md
│   ├── prioritization.md
│   ├── how-might-we.md
│   ├── experience-principles.md
│   ├── process-map/
│   ├── future-journey.md
│   └── metrics.md
├── prototype/
│   ├── slicing-plan.md
│   └── slices/
│       └── <slice>/
├── validate/
│   └── <slice>/
│       ├── research-questions.md
│       ├── test-protocol.md
│       ├── sessions/
│       │   ├── raw/
│       │   └── processed/
│       └── findings.md
└── specify/
    └── <slice>/
```

## Convenções de nomes

| Elemento | Regra | Exemplo |
| --- | --- | --- |
| Pastas de etapa | Verbo no infinitivo, em inglês | `discover/`, `specify/` |
| Pastas e arquivos | Minúsculas, kebab-case | `user-interviews/`, `how-might-we.md` |
| Arquivo de instruções da automação | Maiúsculas, como README | `INSTRUCTIONS.md` |
| Termos de UX | Nome canônico em inglês, sem tradução | `heuristic-evaluation/`, `metrics.md` (HEART) |
| Fatias | Slug curto do módulo ou processo, em inglês | `slices/order-approval/` |
| Arquivos brutos | Nome original preservado | `raw/reuniao-financeiro-2026-11-03.md` |
| Arquivos processados | Slug em inglês + data quando houver | `processed/interview-finance-2026-11-03.md` |

O mesmo slug de fatia é usado em `prototype/slices/`, `validate/` e `specify/`. É ele que liga o protótipo, os testes e a spec de uma mesma parte do sistema.

## Detalhe por etapa

Cada etapa termina num documento de saída (em negrito) que alimenta a seguinte.

### discover/

| Caminho | Conteúdo |
| --- | --- |
| `briefing.md` | Contexto inicial: objetivo, escopo, stakeholders (como papéis) e restrições |
| `system-inventory.md` | Mapa do sistema existente: módulos, telas, stack, banco de dados |
| `sources/code/` | Análise do código: stack, onde está cada coisa, modelo de dados |
| `sources/documentation/` | Docs do repo, ajuda, vídeos, manuais |
| `sources/user-interviews/` | Transcrições de conversas com usuários |
| `sources/support-tickets/` | Tickets de suporte, para levantar as maiores dores |
| `sources/heuristic-evaluation/` | Avaliação heurística e percurso cognitivo da interface |
| `sources/usage-data/` | Dados de uso (forma de coleta a definir) |
| `divergence-map.md` | Cruzamento das fontes: onde elas concordam e onde divergem |
| **`discovery-report.md`** | Relatório de descoberta, com lacunas, hipóteses e critério de saída |

### define/

| Caminho | Conteúdo |
| --- | --- |
| `problem-statements.md` | Declarações de problema |
| `prioritization.md` | Priorização dos problemas |
| `how-might-we.md` | Perguntas "How Might We" |
| `experience-principles.md` | Princípios de experiência |
| `process-map/` | Fluxos ponta a ponta com regras, estados e exceções (um arquivo por processo) |
| `future-journey.md` | Jornada futura |
| **`metrics.md`** | Métricas no modelo HEART |

### prototype/

| Caminho | Conteúdo |
| --- | --- |
| **`slicing-plan.md`** | Fatiamento: quais etapas, módulos, telas ou processos entram e em que ordem |
| `slices/<slice>/` | Protótipo funcional da fatia, com o design system do UX to Spec |

### validate/

| Caminho | Conteúdo |
| --- | --- |
| `<slice>/research-questions.md` | Perguntas de pesquisa derivadas do problema da fatia |
| `<slice>/test-protocol.md` | Roteiro da sessão: pensar em voz alta, tarefas, questionário |
| `<slice>/sessions/` | Gravações e anotações (bruto) e sínteses anonimizadas (processado) |
| **`<slice>/findings.md`** | O que funcionou, o que não funcionou, severidade de cada problema e a decisão: aprovar ou refazer |

### specify/

| Caminho | Conteúdo |
| --- | --- |
| **`<slice>/`** | Spec de desenvolvimento da fatia aprovada, com links para os achados que a justificam |

## Bruto vs processado e .gitignore

Todo material de origem entra em `raw/` e nunca sai da máquina de quem trabalha no projeto. O que sobe para o repositório e acompanha as entregas é só o `processed/`.

|  | `raw/` | `processed/` |
| --- | --- | --- |
| Formato | Qualquer um: .md, PDF, .docx, planilhas, links, gravações | Markdown |
| Pessoas | Nomes reais | Anonimizadas: pessoas viram papéis |
| Git | Ignorado | Versionado |
| Quem gera | Pesquisador ou designer | Automação, seguindo o `INSTRUCTIONS.md` da fonte |

O `.gitignore` do template já vem com as regras:

```
**/raw/*
!**/raw/.gitkeep
```

O `.gitkeep` mantém a pasta vazia no repositório, para que a estrutura exista assim que o projeto é clonado.

## Rastreabilidade

Toda afirmação de um arquivo processado aponta para a sua origem, e toda decisão da spec aponta para os achados que a justificam. A referência é sempre o caminho relativo ao projeto, mais o trecho.

```
> Usuários do financeiro refazem a aprovação quando o pedido muda de centro de custo.
> Origem: discover/sources/user-interviews/raw/reuniao-financeiro-2026-11-03.md (12:40–14:05)
```

A cadeia completa fica assim:

1. `raw/` → trecho original.
2. `processed/` → achado anonimizado, com a origem.
3. `discovery-report.md` e `define/` → problema e prioridade, citando os achados.
4. `validate/<slice>/findings.md` → confirmação ou correção pelo teste com usuários.
5. `specify/<slice>/` → requisito, citando o problema e a validação.

Como o bruto não sobe para o repositório, quem só tem o Git vê a origem pelo caminho, mas não o conteúdo. É o comportamento desejado: a prova existe, mas fica protegida.

## Idioma e internacionalização

Estrutura em inglês desde já; conteúdo em português até o método se estabilizar.

| Elemento | Idioma agora | Depois da internacionalização |
| --- | --- | --- |
| Nomes de pastas e arquivos | Inglês | Inglês (não muda) |
| Identificadores de agentes e comandos | Inglês | Inglês (não muda) |
| Conteúdo dos templates e `INSTRUCTIONS.md` | Português | Inglês, com variante pt-BR |
| Documentação do método | Português | `docs/en/` e `docs/pt-BR/` |
| Material dos projetos (entrevistas, achados) | Idioma do projeto | Idioma do projeto |

Quando chegar a hora de internacionalizar, o trabalho se resume a traduzir texto. Nenhum caminho muda, então nenhuma referência de rastreabilidade quebra.
