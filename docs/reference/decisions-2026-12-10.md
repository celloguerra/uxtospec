# Resolução das contradições e lacunas entre os documentos de referência

Dec 10, 2026 · Marcelo Guerra

Registro das decisões tomadas ao consolidar `01`, `03`, `05` e `folder-structure` no documento mestre. Critérios de desempate, nesta ordem: o que a disciplina de UX já consolidou (NN/g, Atomic Research, RITE, ResearchOps), o que as ferramentas de SDD já padronizaram (BMAD, OpenSpec, Spec Kit, MADR) e os objetivos do UXtoSpec (rastreabilidade, fontes locais, anonimização, pastas em inglês, open source).

## Contradições entre documentos

| # | Tema | Decisão |
| --- | --- | --- |
| 1 | Pasta `.uxtospec` | `.uxtospec/` guarda o método e a configuração do projeto, nunca conteúdo de pesquisa. As fontes ficam em `discover/sources/`. O 01, §5, foi substituído |
| 2 | Entregável da Definição | `cycles/<cycle>/definition.md` é o documento-espinha do ciclo. O escopo acordado é uma seção dele e uma decisão registrada em `decisions/` |
| 3 | Inventário | `system-inventory.md` guarda a visão de experiência: módulos, telas, fluxos, perfis × módulos. Stack, banco e integrações vão para `discover/sources/code/processed/` |
| 4 | Fonte `code/` | Contrato uniforme `raw/` + `processed/`. O `raw/` é um clone fixado num commit, registrado em `source.yaml`, fora do Git e protegido em três camadas (permissão do agente, hook, sistema operacional) |
| 5 | Entrevistas | `user-interviews/` vira `interviews/`. O tipo de participante vai no código: `U-NN` (usuário), `S-NN` (stakeholder) |
| 6 | Projeto × demanda | Dois níveis. O projeto é declarado no setup (`.uxtospec/config.yaml`). Cada demanda abre um ciclo (`cycles/<cycle>/cycle.yaml`): ajuste, nova funcionalidade, produto ou módulo novo, redesenho completo. A trilha sai do cruzamento dos dois |
| 7 | Stack do protótipo | Vale o 03. O princípio antigo "protótipo na stack real" vira "fidelidade de comportamento, não de stack" |

## Lacunas do contrato de pastas

| # | Tema | Decisão |
| --- | --- | --- |
| 8 | IDs de rastreabilidade | IDs imutáveis com prefixo por tipo (F, D, H, Q, PER, P, XP, HMW, M, FL, V, R, DEC). Links sempre pelo ID. `uxtospec check` valida a cadeia e detecta colisões; a renumeração é manual, antes do merge |
| 9 | Nome do arquivo bruto | Nunca nome de pessoa. Padrão `AAAA-MM-DD_<tipo>_<código>.<ext>` (exceção documentada ao kebab-case). A chave código → pessoa fica em `.uxtospec/local/participants.csv`, fora do Git |
| 10 | Ciclos de validação | Uma pasta por rodada (`round-NN/`), nunca sobrescrita, com `round.yaml` (URL e commit testados). Tag do protótipo: `proto/<cycle>/<slice>/rNN` |
| 11 | Decisões | `decisions/NNNN-<slug>.md` no formato MADR, uma pasta para o projeto todo |
| 12 | Divergências | Classe obrigatória em cada D-NNN: `aligned`, `gap`, `conflict`, `hidden-rule` |
| 13 | Arquivos sem lugar | Links em `raw/links.md`; conversões em `raw/_converted/`; base visual em `decisions/`; artefatos do relatório em `discover/artifacts/`; saída de adaptador em `specify/exports/<target>/` |
| 14 | Protótipo | Um app só (`prototype/app/`), uma pasta e uma rota por fatia, design system compartilhado. Isolamento pela URL de preview do commit marcado |
| 15 | Cenários | `?scenario=default\|empty\|loading\|error\|no-permission`, em inglês |
| 16 | Persistência e SPA | Armazenamento por sessão de teste (`?session=U-04`), "Zerar dados" no painel do moderador e `?reset=1`. O template sai com `vercel.json` e `public/_redirects`. Modo hash como plano B |
| 17 | Greenfield | Cada fonte de brownfield tem uma equivalente: `constraints`, `reviews`, `competitors`, `current-solution` |
| 18 | Severidade | Escala 0–4 de Nielsen. "Grave ou catastrófico" = 3–4. Notas 3 e 4 pedem dois avaliadores (um pode ser agente de IA, marcado como tal) |
| 19 | Princípios | Entram como constituição do método (`.uxtospec/constitution.md`), checada pelos agentes |

## Repositório

| # | Tema | Decisão |
| --- | --- | --- |
| 20 | README antigo | O histórico foi recomeçado numa branch órfã. O repositório remoto é apagado e recriado vazio, para que o commit antigo não fique acessível pelo SHA. Uma lista local de termos proibidos roda no pre-commit; na CI, só via secret |
| 21 | `docs/reference/` | Os documentos do método são públicos. O README antigo foi para `_private/`, que está no `.gitignore` |
| 22 | Nomes | "UXtoSpec" na prosa, "uxtospec" no técnico, "Marcelo Guerra" como autor e titular da licença |

## Ajustes aceitos na revisão

- Os nomes originais do `folder-structure` e do `05` continuam valendo (`system-inventory.md`, `discovery-report.md`, `documentation/`, `support-tickets/`, `heuristic-evaluation/`, `usage-data/`, `problem-statements.md`, `experience-principles.md`). A única renomeação é `user-interviews/` → `interviews/`.
- Priorização e plano de fatiamento são do ciclo: `cycles/<cycle>/prioritization.md` e `cycles/<cycle>/slicing-plan.md` (ordem, dependências, status), mais `cycles/<cycle>/slices/<slice>.md` por fatia.
- A spec canônica é organizada por capacidade, não por fatia: `specify/<capability>/spec.md` + `behavior-record.md`. O `spec-delta/` do ciclo usa as mesmas capacidades e é incorporado no fechamento.
- Slugs de ciclos, fatias, capacidades e decisões em inglês; o conteúdo dos arquivos no idioma do projeto.
- Só a CLI (`uxtospec import`, `uxtospec source update`) escreve em `raw/`. O agente só lê.
- No Windows, a terceira camada de proteção usa `attrib +R` se for simples; senão, valem só as camadas 1 e 2, e isso é documentado.
- O atualizador do método nunca toca `config.yaml` nem `.uxtospec/local/`.
- Novos IDs: `Q-NN` (pergunta em aberto), `HMW-NN` (How Might We), `M-NN` (métrica).
- Caminhos fixados agora; o M1 implementa o mínimo (um ciclo, trilha pelo rascunho, fechamento de ciclo depois do M6).
- Node: mínimo 22 (`engines >=22`); desenvolvimento e CI em 24.
