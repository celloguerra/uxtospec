# Etapa 1: Descoberta (`discover/`)

Primeiro diamante, lado divergente: entender o sistema, as pessoas e as dores a partir de evidências, antes de decidir qualquer coisa.

- **Entrada:** a triagem (`.uxtospec/config.yaml`, `cycles/<cycle>/cycle.yaml`) e o material bruto das fontes.
- **Saída:** `discover/discovery-report.md`, validado pelo designer.
- **Papel da IA:** converter, extrair, anonimizar, cruzar e redigir. O designer valida os achados, com contexto e empatia. É o contraponto ao AI slop.

A descoberta acumula entre ciclos. Num ciclo novo, as fontes, os achados e o relatório anteriores continuam valendo, e a trilha pode pedir só uma **descoberta focada**, registrada em `cycles/<cycle>/discovery.md`.

## 1. Briefing

`discover/briefing.md`. Antes de analisar as fontes, definir:

- por que o projeto existe e qual é o objetivo de negócio;
- quais perguntas a descoberta precisa responder;
- o que está fora do escopo;
- stakeholders (como papéis) e restrições.

Sem isso, a IA analisa tudo e não prioriza nada.

## 2. Inventário do sistema

`discover/system-inventory.md`. O mapa onde todos os achados se encaixam, do ponto de vista da experiência:

- módulos, telas e fluxos principais;
- perfis de usuário, cruzados com os módulos que cada um usa (matriz perfis × módulos).

Stack, banco e integrações não entram aqui: ficam nas notas da fonte `code/`, e cada módulo do inventário aponta para elas. No greenfield, o inventário descreve a solução atual (planilha, papel, processo manual) e o que se espera do produto.

## 3. Fontes

Cada fonte é uma pasta em `discover/sources/<fonte>/` com `INSTRUCTIONS.md`, `raw/` e `processed/`. O `INSTRUCTIONS.md` diz o que entra ali e como o agente trata o material. Ele aponta para as instruções genéricas do método em `.uxtospec/` e acrescenta só o que é específico do projeto.

| Fonte (brownfield) | O que guarda | O que responde |
| --- | --- | --- |
| `code/` | Clone do repositório fixado num commit (`source.yaml`) | O que o sistema **faz**: stack, banco, tabelas, regras no código |
| `documentation/` | Docs do repositório, ajuda, manuais, vídeos | O que o sistema **deveria** fazer |
| `interviews/` | Transcrições de entrevistas e reuniões com usuários (U) e stakeholders (S), inclusive as geradas por assistentes de IA | O que as pessoas **vivem**; objetivos de negócio e restrições |
| `support-tickets/` | Tickets, agrupados por tema, frequência e área do sistema | O que de fato **dói**: ranking de dores |
| `heuristic-evaluation/` | Avaliação heurística (10 heurísticas de Nielsen) e percurso cognitivo nas telas existentes; idealmente observação de uso real, mesmo por gravação de tela | Onde a interface falha, com severidade 0–4 |
| `usage-data/` | Analytics, logs, funis, abandono, telas pouco usadas | O que as pessoas fazem de verdade |

As fontes equivalentes do greenfield (`constraints/`, `reviews/`, `competitors/`, `current-solution/`) estão em [folder-structure.md](folder-structure.md#fontes-no-greenfield).

TODO(decisão): como coletar os dados de uso (`usage-data/`).

### Entrada do material

Todo material entra pela CLI, rodada pela pessoa. O agente nunca escreve no `raw/`. A pasta da fonte (`INSTRUCTIONS.md`, `raw/`, `processed/`) nasce na primeira importação.

```bash
# Material de uma pessoa: um arquivo por vez. O nome fica só na chave local.
uxtospec import "reunião com a analista.md" --source interviews \
  --new-participant user --name "…" --date 2026-11-03 --consent "gravação e uso interno"
uxtospec import segunda-conversa.md --source interviews --participant U-04

# Outros arquivos: o nome original é mantido.
uxtospec import manual.pdf export-tickets.csv --source documentation

# Links, com a data de acesso.
uxtospec import --source documentation --link https://exemplo.com/ajuda

# Código: um clone por repositório, fixado no commit.
uxtospec source update code --repo git@github.com:org/backend.git
uxtospec source update code          # atualiza todos e grava o SHA novo
```

- Material de pessoa é renomeado para `AAAA-MM-DD_<tipo>_<código>.<ext>` (`2026-11-03_interview_U-04.md`), e a pessoa é registrada em `.uxtospec/local/participants.csv` com o consentimento e a data de descarte.
- PDF, .docx, planilhas e afins são convertidos para `raw/_converted/` quando há `markitdown` ou `pandoc` instalado. Sem conversor, a CLI avisa: o agente lê PDF direto, e os outros formatos precisam de um dos dois.
- No fim, a CLI trava o `raw/` contra escrita.

### Processamento

O agente lê o `raw/` e escreve no `processed/`, seguindo o `INSTRUCTIONS.md` da fonte:

- cada achado ganha um ID (`F-INT-012`), uma linha `Origem:` com caminho e trecho, e o participante como código e papel;
- pessoas viram papéis: nenhum nome real no processado;
- o que não tem evidência vira pergunta (Q) ou hipótese (H), nunca achado;
- todo achado nasce com `Status: draft`; o designer revisa e promove para `active`, e só achados `active` entram na síntese.

No Claude Code, a etapa é conduzida pela skill `uxtospec-discover` (diz onde a descoberta está e conduz briefing, inventário, divergências e relatório) e o processamento pela skill `uxtospec-process-source`, um arquivo por vez. Os procedimentos ficam em `.uxtospec/agents/discover/`, neutros em relação ao agente.

Regras completas em [traceability.md](traceability.md).

## 4. Síntese e triangulação

O cruzamento das fontes: o código mostra o que o sistema faz, a documentação o que deveria fazer, as conversas o que as pessoas vivem, os tickets e os dados o que de fato dói.

`discover/divergence-map.md` registra cada comparação como `D-NNN`, com:

- os achados comparados (F-IDs);
- a classe, obrigatória:

| Classe | Significado |
| --- | --- |
| `aligned` | As fontes concordam. Mostra a cobertura: o que foi confirmado por mais de uma fonte |
| `gap` | A regra existe numa fonte e falta em outra |
| `conflict` | As fontes dizem coisas diferentes |
| `hidden-rule` | O sistema faz algo que nenhuma documentação nem fala registra |

- o destino: vira problema (P), vira pergunta para stakeholder (Q), vira requisito direto ou fica só registrada.

A **regra escondida** é o achado mais valioso do brownfield: é ali que mora o risco de uma migração perder um comportamento de que o negócio depende sem saber.

## 5. Artefatos

Em `discover/artifacts/`, cada um num arquivo próprio e com rastreabilidade, porque são citados na Definição e na validação:

- `affinity-map.md`: mapa de afinidade dos achados;
- `current-journey.md`: jornada atual;
- `personas/PER-NN.md`: personas ou jobs to be done.

## 6. Relatório de descoberta (entregável)

`discover/discovery-report.md`. O equivalente ao brief do BMAD. Contém:

- consolidação das fontes, com o que cada uma cobriu;
- dores priorizadas;
- mapa de divergências resumido, com as regras escondidas em destaque;
- links para os artefatos;
- **lacunas e hipóteses:** o que ainda não se sabe (Q-NN) e o que se supõe (H-NN), para a spec não tratar suposição como fato.

## 7. Critério de saída

- Cada fonte processada ou marcada como indisponível, com o motivo.
- Divergências registradas e classificadas.
- Dores priorizadas.
- Lacunas e hipóteses explícitas.
- Relatório validado pelo designer.
