# Rastreabilidade e anonimização

A rastreabilidade é o cérebro do método. Todo requisito da spec chega, por uma cadeia de IDs, até o trecho de entrevista, ticket, linha de código ou sessão de teste que o justifica. Sem isso, o UXtoSpec seria só mais um gerador de documentos.

## A cadeia

```mermaid
flowchart LR
  RAW["raw/<br/>trecho original"] --> F["F-…<br/>achado processado"]
  F --> D["D-NNN<br/>divergência"]
  F --> P["P-NN<br/>problema"]
  D --> P
  P --> HMW["HMW-NN"] --> SL["fatia"]
  P --> FL["FL-NN<br/>processo"] --> SL
  SL --> V["V-NNN<br/>achado de validação"]
  V --> R["R-NNN<br/>requisito"]
  P --> R
  V -. "muda o protótipo" .-> DEC["DEC-NNNN<br/>decisão"]
  DEC --> R
```

1. `raw/` → trecho original (local).
2. `processed/` → achado anonimizado (F), com a origem.
3. `discovery-report.md` e `define/` → problema e prioridade, citando os achados.
4. `cycles/<cycle>/validate/<slice>/round-NN/findings.md` → confirmação ou correção pelo teste com usuários (V).
5. `specify/<capability>/spec.md` → requisito (R), citando o problema e a validação.

## IDs

Todo item rastreável tem um ID imutável, com prefixo por tipo. Os links entre documentos são sempre pelo ID, nunca pelo texto.

| Tipo | Formato | Exemplo | Onde nasce |
| --- | --- | --- | --- |
| Participante | `U-NN` (usuário), `S-NN` (stakeholder) | U-04, S-02 | `.uxtospec/local/participants.csv` (local) |
| Achado de fonte | `F-<fonte>-NNN` | F-INT-012, F-COD-031 | `discover/sources/*/processed/` |
| Divergência | `D-NNN` | D-004 | `discover/divergence-map.md` |
| Hipótese | `H-NN` | H-03 | `discover/discovery-report.md` |
| Pergunta em aberto | `Q-NN` | Q-11 | Onde a lacuna aparece (relatório, definição, spec) |
| Persona | `PER-NN` | PER-01 | `discover/artifacts/personas/` |
| Problema | `P-NN` | P-07 | `define/problem-statements.md` |
| Princípio de experiência | `XP-NN` | XP-02 | `define/experience-principles.md` |
| How Might We | `HMW-NN` | HMW-05 | `cycles/<cycle>/how-might-we.md` |
| Métrica | `M-NN` | M-03 | `cycles/<cycle>/metrics.md` |
| Fluxo de processo | `FL-NN` | FL-05 | `define/process-map/` |
| Achado de validação | `V-NNN` | V-018 | `cycles/<cycle>/validate/<slice>/round-NN/findings.md` |
| Requisito | `R-NNN` | R-042 | `specify/<capability>/spec.md` |
| Decisão | `DEC-NNNN` | DEC-0007 | `decisions/NNNN-<slug>.md` |

Códigos de fonte: `INT` (interviews), `DOC` (documentation), `COD` (code), `SUP` (support-tickets), `HEU` (heuristic-evaluation), `USE` (usage-data). No greenfield: `CON` (constraints), `REV` (reviews), `CMP` (competitors), `CUR` (current-solution).

TODO(decisão): as perguntas em aberto (Q) nascem onde a lacuna aparece. Falta decidir se existe também um registro central de perguntas (por exemplo `discover/questions.md`) ou só um índice gerado pelo `uxtospec check`.

### Regras dos IDs

- **Únicos no projeto e para sempre.** Um ID nasce uma vez, nunca muda e nunca é reaproveitado, mesmo entre ciclos.
- **Revisão humana.** Achados (F) e divergências (D) nascem com `Status: draft`, escritos pelo agente. Só o designer promove para `active`, depois de revisar. Problemas, relatório e o resto da síntese citam só achados `active`.
- **Descartar não é apagar.** Um item descartado recebe `Status: deprecated` e continua no arquivo, para que as referências antigas não quebrem.
- **Requisito tem ID global** (`R-042`), com a capacidade e o módulo no metadado. Um ID com o nome do módulo quebraria quando o módulo muda de nome, e módulos mudam de nome em toda Definição.
- **Colisão de IDs** (duas pessoas criando o mesmo ID em branches diferentes) é detectada pelo `uxtospec check`. A renumeração é manual, antes do merge.

## Formato de um item

Cada item é um título com o ID na frente, seguido dos metadados e da linha de origem.

```markdown
### F-INT-012 — Aprovação refeita quando o pedido muda de centro de custo

Participante: U-04 (usuário, perfil: analista financeiro)
Status: draft

Usuários do financeiro refazem a aprovação quando o pedido muda de centro de custo.

Origem: discover/sources/interviews/raw/2026-11-03_interview_U-04.md (12:40–14:05)
```

Campos que o `check` lê dentro de um item: `Origem:`, `Status:` (`draft`, `active` ou `deprecated`; perguntas usam `open` ou `answered`) e, nas divergências, `Classe:` (`aligned`, `gap`, `conflict` ou `hidden-rule`). Os campos podem vir em negrito (`**Origem:**`) e também são aceitos em inglês (`Origin:`, `Class:`). TODO(decisão): nome canônico dos campos. A regra de idioma pede inglês para o que é contrato, e os documentos usam `Origem:` desde o início.

O item vai do título com ID até o próximo título do mesmo nível ou acima. Decisões são a exceção: o ID vem do nome do arquivo (`decisions/0007-orders-slice-scope.md` é `DEC-0007`). IDs dentro de blocos de código são exemplos e não contam como definição nem como referência.

Formatos da linha `Origem:`:

| De onde vem | Formato |
| --- | --- |
| Material bruto | Caminho relativo ao projeto + trecho (tempo, página, linha) |
| Código | Caminho no clone + linha, com o SHA registrado em `source.yaml`: `discover/sources/code/raw/src/orders/service.ts:212` |
| Outros itens | Lista de IDs: `Origem: F-INT-012, F-SUP-004, D-002` |

**O que não tem evidência vira pergunta (Q) ou hipótese (H), nunca fato.** Uma hipótese diz o que precisaria ser verdade e como verificar.

## `uxtospec check`

O `check` é a constituição do método aplicada por máquina. Ele lê todos os markdown do projeto, menos `raw/` e `.uxtospec/`, e sai com código 1 se houver erro.

| Regra | Nível |
| --- | --- |
| Cada ID é definido uma vez só. Exceção: um requisito pode aparecer no `spec-delta/` de um ciclo e na spec canônica | Erro |
| Todo ID citado existe | Erro |
| Todo F tem `Origem:` com um caminho em `raw/` (o arquivo pode não existir na máquina de quem só tem o Git) | Erro |
| Todo D tem uma classe válida | Erro |
| Todo P cita pelo menos um F ou D | Erro |
| Todo R cita pelo menos um P ou V | Erro |
| Todo R cita um P **e** um V, como pede o critério de saída da especificação. TODO(decisão): o registro de 2026-12-10 propôs P **ou** V; o `05` exige os dois | Aviso |
| Nenhum caminho do projeto (inclusive em `raw/`) e nenhum markdown processado contém um nome da chave local de participantes. A comparação ignora acentos, maiúsculas e separadores (`Ana Souza`, `ana-souza`). A mensagem cita o código, nunca o nome | Erro |
| O item nasceu no lugar previsto pelo contrato de pastas (P em `define/problem-statements.md`, V em `findings.md` etc.) e o F está na pasta da sua fonte | Aviso |
| D cita os F comparados; HMW, V, XP, FL, M e PER têm `Origem:` | Aviso |
| Um item ativo cita um item `deprecated` | Aviso |
| Um item, ou o texto corrido de um documento fora de `discover/sources/`, cita um F ou D ainda em `draft` | Aviso |

```
uxtospec check              # erros e avisos, com arquivo e linha
uxtospec check --matrix     # e a matriz de rastreabilidade em markdown
uxtospec next-id F-INT      # próximo ID livre do prefixo (F-INT-013, P-08, DEC-0003…)
```

A matriz (R → P e V → F → origem) é gerada a cada execução, e não mantida à mão. Para guardá-la, redirecione a saída para um arquivo.

O `next-id` olha só a cópia local. Duas pessoas em branches diferentes ainda podem criar o mesmo ID: o `check` acusa a colisão depois do merge das duas, e a renumeração é manual.

## Anonimização

No processado, pessoas viram papéis e códigos. Anonimizar vem antes de qualquer arquivo processado existir.

- **Códigos de participante.** Cada pessoa recebe um código (`U-04`, `S-02`) na importação. O código vai no nome do arquivo bruto e em todo o processado.
- **Chave local.** A ligação código → pessoa fica em `.uxtospec/local/participants.csv`, fora do Git. Ela também registra o consentimento (o que a pessoa autorizou) e a data prevista de descarte do bruto.
- **Nome de arquivo nunca leva nome de pessoa.** A CLI renomeia o arquivo na importação: `2026-11-03_interview_U-04.md`.
- **Grupos pequenos.** Cargo ou área podem identificar alguém ("o diretor financeiro" é uma pessoa só). Nesses casos, usar um papel mais genérico.
- **Clientes, empresas e sistemas de terceiros** também são anonimizados no processado quando o projeto pede sigilo.
