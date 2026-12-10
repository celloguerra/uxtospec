# Estrutura de pastas

Esta árvore é um **contrato**. Achados, fontes, decisões e specs se referenciam por caminho e por ID. Renomear uma pasta quebra a rastreabilidade de todos os projetos que já usam o método. Mudança aqui só com decisão registrada e nota de migração.

## Princípios

- **Uma pasta por etapa**, com os verbos do Double Diamond: `discover`, `define`, `prototype`, `validate`, `specify`. Na árvore, a validação mora dentro de cada ciclo (`cycles/<cycle>/validate/`), porque cada rodada pertence a uma demanda.
- **O método fica separado do projeto.** `.uxtospec/` guarda o método e a configuração. As pastas de etapa guardam só o trabalho do projeto. Atualizar o método nunca toca o trabalho.
- **O que acumula fica na raiz, o que é da demanda fica no ciclo.** Fontes, achados, problemas, princípios, protótipo, spec e decisões crescem ao longo da vida do projeto. Escopo, priorização, fatias, rodadas de teste e delta da spec pertencem a um ciclo (`cycles/<cycle>/`).
- **Bruto fica local, processado sobe.** Todo material de origem tem `raw/` (fora do Git) e `processed/` (markdown anonimizado, versionado).
- **A estrutura nasce com o trabalho.** Pastas de fontes, ciclos, fatias e rodadas só são criadas quando há material para elas.
- **Vocabulário consagrado de UX**, com o nome canônico em inglês: Double Diamond, HEART, How Might We, think-aloud.

## Árvore (brownfield)

Itens marcados `(local)` estão no `.gitignore` e nunca saem da máquina de quem trabalha no projeto.

```
<project>/
├── .uxtospec/                         # método + configuração do projeto
│   ├── config.yaml                    # do projeto: terreno, escopo, tipo, destino, fontes (nunca sobrescrito)
│   ├── constitution.md                # princípios do método (substituído na atualização)
│   ├── AGENTS.md                      # instruções gerais para agentes (substituído na atualização)
│   ├── manifest.json                  # versão do método e hash de cada arquivo instalado
│   ├── templates/                     # templates dos documentos (substituído na atualização)
│   ├── agents/<stage>/                # procedimentos dos agentes por etapa (substituído na atualização)
│   ├── scripts/                       # scripts do método (substituído na atualização)
│   └── local/                         (local)
│       └── participants.csv           # chave U-NN/S-NN → pessoa, consentimento, descarte
├── .claude/                           # adaptador do Claude Code (criado pelo instalador)
│   ├── settings.json                  # proteção do raw/ (deny + hook)
│   └── skills/uxtospec-*/             # skills do método (substituídas na atualização)
├── CLAUDE.md                          # bloco uxtospec que carrega o método (o resto é do projeto)
│
│   # ── acumula entre ciclos ─────────────────────────────────────
├── discover/
│   ├── briefing.md
│   ├── system-inventory.md            # módulos, telas, fluxos, perfis × módulos
│   ├── sources/
│   │   ├── code/
│   │   │   ├── INSTRUCTIONS.md
│   │   │   ├── source.yaml            # URL, branch e SHA analisado de cada repositório
│   │   │   ├── raw/<repositório>/     (local, somente leitura) um clone por repositório, fixado no SHA
│   │   │   └── processed/             # F-COD-NNN: stack, banco, regras, mapa de módulos
│   │   ├── documentation/             # mesmo contrato: INSTRUCTIONS.md, raw/, processed/
│   │   ├── interviews/                # usuários (U-NN) e stakeholders (S-NN)
│   │   │   ├── INSTRUCTIONS.md
│   │   │   ├── raw/                   (local) 2026-11-03_interview_U-04.md, links.md, _converted/
│   │   │   └── processed/             # F-INT-NNN
│   │   ├── support-tickets/
│   │   ├── heuristic-evaluation/
│   │   └── usage-data/
│   ├── divergence-map.md              # D-NNN: aligned | gap | conflict | hidden-rule
│   ├── artifacts/
│   │   ├── affinity-map.md
│   │   ├── current-journey.md
│   │   └── personas/PER-NN.md         # ou jobs to be done
│   └── discovery-report.md            # relatório, com lacunas (Q-NN) e hipóteses (H-NN)
├── define/
│   ├── problem-statements.md          # registro global P-NN
│   ├── experience-principles.md       # XP-NN
│   └── process-map/                   # FL-NN, um arquivo por processo
├── prototype/
│   └── app/                           # um app só, evolui entre ciclos
│       ├── vercel.json                # fallback de SPA (Vercel)
│       ├── public/_redirects          # fallback de SPA (Netlify)
│       └── src/
│           ├── design-system/
│           └── slices/<slice>/        # uma pasta e uma rota por fatia, com seed.ts
├── specify/
│   ├── <capability>/
│   │   ├── spec.md                    # spec canônica, R-NNN com origem
│   │   └── behavior-record.md         # registro de comportamento
│   └── exports/<target>/              # saída gerada por adaptador, nunca editada à mão
├── decisions/
│   └── NNNN-<slug>.md                 # DEC-NNNN, formato MADR
│
│   # ── pertence a cada ciclo ────────────────────────────────────
└── cycles/
    └── <cycle>/                       # ex.: 2026-11-03-full-redesign
        ├── cycle.yaml                 # demanda, trilha, etapas, fatias, status
        ├── discovery.md               # descoberta focada, quando houver
        ├── prioritization.md          # priorização: define o escopo da demanda
        ├── how-might-we.md            # HMW-NN
        ├── future-journey.md
        ├── metrics.md                 # M-NN, modelo HEART
        ├── definition.md              # documento-espinha + escopo acordado
        ├── slicing-plan.md            # ordem, dependências e status das fatias
        ├── slices/<slice>.md          # objetivo, critério de pronto, capacidades, achados herdados
        ├── validate/<slice>/round-NN/
        │   ├── round.yaml             # URL e commit testados, datas, participantes
        │   ├── research-questions.md
        │   ├── test-protocol.md       # tarefas, think-aloud, questionário
        │   ├── sessions/
        │   │   ├── raw/               (local) gravações e anotações
        │   │   └── processed/         # uma síntese anonimizada por sessão
        │   ├── findings.md            # V-NNN com severidade 0–4 e a decisão
        │   └── changes.md             # o que muda no protótipo e por quê (V → DEC)
        └── spec-delta/<capability>/   # requisitos adicionados, alterados e removidos
```

### Fontes no greenfield

As fontes mantêm o mesmo contrato interno (`INSTRUCTIONS.md`, `raw/`, `processed/`). O setup liga as fontes conforme o terreno.

| Brownfield | Greenfield | O que responde |
| --- | --- | --- |
| `interviews/` | `interviews/` | Comportamento, dor, objetivo de negócio |
| `documentation/` | `documentation/`: documentos de negócio, normas, regulação, planilhas atuais | Regras e restrições |
| `code/` | `constraints/`: stack já decidida, integrações obrigatórias (opcional) | O que limita a solução |
| `support-tickets/` | `reviews/`: avaliações de concorrentes, fóruns, reclamações públicas | Dores do mercado |
| `heuristic-evaluation/` | `competitors/`: avaliação competitiva de 2 a 4 concorrentes | Como outros resolvem o problema |
| `usage-data/` | `current-solution/`: observação da solução atual (planilha, papel, processo manual) | Uso real antes do produto |

## O que acumula e o que pertence ao ciclo

| Acumula entre ciclos (raiz) | Pertence ao ciclo (`cycles/<cycle>/`) |
| --- | --- |
| Fontes e achados F (`discover/sources/`) | `cycle.yaml`: demanda, trilha, etapas ativas, status |
| Inventário, divergências, artefatos, relatório de descoberta | `discovery.md`: descoberta focada, quando houver |
| Problemas P, princípios XP, mapa de processos FL | `prioritization.md`, `how-might-we.md`, `future-journey.md`, `metrics.md`, `definition.md` |
| App de protótipo e design system | `slicing-plan.md` e `slices/<slice>.md` |
| Spec canônica (`specify/<capability>/`) | `validate/<slice>/round-NN/`: rodadas de teste |
| Decisões (`decisions/`) | `spec-delta/<capability>/`: o que o ciclo muda na spec |

**Fechamento do ciclo:** o `spec-delta/` é incorporado à spec canônica em `specify/`, o `status` do `cycle.yaml` vira `closed` e a pasta do ciclo fica congelada como trilha de auditoria. Pasta de ciclo fechado nunca é editada.

## `.uxtospec/`

| Caminho | Dono | Na atualização do método |
| --- | --- | --- |
| `config.yaml` | Projeto | Nunca tocado |
| `local/` | Pessoa que trabalha no projeto | Nunca tocado (e nunca versionado) |
| `constitution.md`, `AGENTS.md`, `templates/`, `agents/`, `scripts/` | Método | Substituídos pela nova versão, exceto os arquivos editados localmente (detectados pelo `manifest.json`), que são mantidos com aviso |
| `manifest.json` | Instalador | Regravado a cada instalação |

Exemplo de `config.yaml`. O esquema exato é definido no M1.

```yaml
created_with: 0.1.0          # versão do UXtoSpec que criou o projeto (a versão instalada fica no manifest.json)
language: pt-BR              # idioma do conteúdo do projeto
terrain: brownfield          # greenfield | brownfield
scope: system                # system | feature
project_type: system         # TODO(decisão): taxonomia de tamanho de projeto
target: dev-team             # dev-team | openspec | spec-kit | bmad | vibe-coding
agents: [claude-code]
sources: [code, documentation, interviews, support-tickets, heuristic-evaluation, usage-data]
```

Exemplo de `cycle.yaml`:

```yaml
id: 2026-11-03-full-redesign
opened: 2026-11-03
demand: full-redesign        # adjustment | new-feature | new-product | full-redesign
track: full                  # sugerida por projeto × demanda; trocar exige decisão registrada
stages: [discover, define, prototype, validate, specify]
slices: [orders, approval, billing]
status: active               # active | closed
```

## Convenções de nomes

| Elemento | Regra | Exemplo |
| --- | --- | --- |
| Pastas de etapa | Verbo no infinitivo, em inglês | `discover/`, `specify/` |
| Pastas e arquivos | Minúsculas, kebab-case, em inglês | `interviews/`, `how-might-we.md` |
| Instruções da automação | Maiúsculas, como README | `INSTRUCTIONS.md` |
| Termos de UX | Nome canônico em inglês | `heuristic-evaluation/`, `metrics.md` (HEART) |
| Ciclos | Data de abertura + slug curto em inglês | `cycles/2026-11-03-full-redesign/` |
| Fatias | Slug curto do módulo ou processo, em inglês | `slices/order-approval.md` |
| Capacidades | Slug curto da capacidade do sistema, em inglês | `specify/orders/` |
| Decisões | Número de 4 dígitos + slug em inglês | `decisions/0007-orders-slice-scope.md` |
| Arquivos brutos de pessoas | `AAAA-MM-DD_<tipo>_<código>.<ext>`, sem nome de pessoa (exceção documentada ao kebab-case: o sublinhado separa campos, e o código repete o ID). A CLI renomeia na importação | `raw/2026-11-03_interview_U-04.md` |
| Outros arquivos brutos | Nome original preservado. O `uxtospec check` acusa se o nome trouxer alguém da chave de participantes | `raw/manual-do-usuario-v3.pdf` |
| Arquivos processados | Nome do bruto em kebab-case e minúsculas | `processed/2026-11-03-interview-u-04.md` |
| Tags do protótipo | `proto/<cycle>/<slice>/rNN` | `proto/2026-11-03-full-redesign/orders/r01` |

O mesmo slug de fatia é usado em `cycles/<cycle>/slices/`, em `prototype/app/src/slices/` e em `cycles/<cycle>/validate/`. É ele que liga o plano, o protótipo e os testes de uma mesma parte do sistema. O conteúdo dos arquivos fica no idioma do projeto.

## Bruto vs processado

|  | `raw/` | `processed/` |
| --- | --- | --- |
| Formato | Qualquer um: .md, PDF, .docx, planilhas, links, gravações, clone de repositório | Markdown |
| Pessoas | Códigos no nome do arquivo; nomes reais no conteúdo | Anonimizadas: pessoas viram papéis e códigos |
| Git | Ignorado | Versionado |
| Quem escreve | Só a CLI (`uxtospec import`, `uxtospec source update`) | O agente, seguindo o `INSTRUCTIONS.md` da fonte, com revisão humana |

- **Links** ficam em `raw/links.md`, um por linha, com data de acesso. Páginas importantes ganham uma cópia em `.md` no `raw/`, porque a web muda.
- **Conversões** de PDF, .docx e planilhas vão para `raw/_converted/<mesmo-nome>.md`. Conversão continua sendo bruto: não é análise nem anonimização. O cabeçalho aponta o original e a ferramenta usada.

O instalador acrescenta ao `.gitignore` um bloco marcado (`# uxtospec:start` … `# uxtospec:end`), sem tocar no resto do arquivo:

```
**/raw/*
!**/raw/.gitkeep
.uxtospec/local/
```

O `.gitkeep` mantém a pasta vazia no repositório, para que a estrutura exista assim que o projeto é clonado.

### Proteção do `raw/` contra escrita

O agente só lê o `raw/`. Três camadas garantem isso:

1. **Permissão do agente.** No Claude Code, regras `deny` no `.claude/settings.json`: `Edit(**/raw/**)`, e `Read` e `Edit` de `.uxtospec/local/**` (a chave de participantes). O adaptador de cada ferramenta traduz esta camada.
2. **Hook.** Um `PreToolUse` (`.uxtospec/scripts/guard-raw.mjs`) que recusa escrita em `raw/` e em `.uxtospec/local/`, inclusive por comando de shell (`sed -i`, `mv`, `cp`, redirecionamento), que a regra de permissão não cobre.
3. **Sistema operacional.** A CLI tira a permissão de escrita do `raw/` depois de importar (`chmod -R a-w`) e devolve só durante `uxtospec import` e `uxtospec source update`. No Windows, a CLI ainda não trava: valem só as camadas 1 e 2. TODO(decisão): `attrib +R` no Windows.

Como o `raw/` fica travado, apagar a pasta de um projeto com `rm -rf` falha. Para descartar o material bruto (por exemplo, na data de descarte registrada na chave de participantes), devolva a escrita antes: `chmod -R u+w discover/sources/*/raw`.

## Rastreabilidade

Toda afirmação de um arquivo processado aponta para a sua origem, e toda decisão da spec aponta para os achados que a justificam. As regras de IDs e de origem estão em [traceability.md](traceability.md).

Como o bruto não sobe para o repositório, quem só tem o Git vê a origem pelo caminho, mas não o conteúdo. É o comportamento desejado: a prova existe, mas fica protegida.

## Idioma

| Elemento | Agora | Depois da internacionalização |
| --- | --- | --- |
| Nomes de pastas, arquivos, slugs, parâmetros, IDs | Inglês | Inglês (não muda) |
| Identificadores de agentes e comandos | Inglês | Inglês (não muda) |
| Conteúdo dos templates e `INSTRUCTIONS.md` | Português | Inglês, com variante pt-BR |
| Documentação do método | Português (`docs/pt-BR/`) | `docs/en/` e `docs/pt-BR/` |
| Material dos projetos | Idioma do projeto | Idioma do projeto |

Quando chegar a hora de internacionalizar, o trabalho se resume a traduzir texto. Nenhum caminho muda, então nenhuma referência de rastreabilidade quebra.
