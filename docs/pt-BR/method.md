# UXtoSpec: o método

O UXtoSpec é um método de processo de UX, guiado por evidências, que termina numa especificação de desenvolvimento de software. Este é o documento mestre: o índice do método e a fonte da verdade. Os documentos de trabalho em que ele foi desenhado estão em [`docs/reference/`](../reference/README.md), como histórico.

## Posicionamento

O UXtoSpec **não substitui** o Spec-Driven Development (SDD): é a etapa anterior. Ferramentas como Spec Kit, OpenSpec e BMAD começam do requisito ou do PRD e assumem que já se sabe o que construir. O UXtoSpec começa da pesquisa e do processo de UX e entrega a essas ferramentas, ou a um time de dev sem método nenhum, uma spec em que cada requisito aponta o problema e a evidência que o justificam.

Recoloca o humano no centro, contra o "AI slop": **a IA extrai, organiza e redige; as decisões e o aceite são das pessoas.** O método se apoia na estrutura de UX consolidada no mundo: Double Diamond, heurísticas de Nielsen, HEART, How Might We, teste moderado com think-aloud, severidade de problemas.

| O UXtoSpec **é** | O UXtoSpec **não é** |
| --- | --- |
| Um processo de design centrado no usuário e no processo | Um substituto para o SDD |
| A etapa que antecede e alimenta a especificação | Uma ferramenta de geração de código |
| Aplicável a sistemas novos (greenfield) e existentes (brownfield) | Um processo fixo de muitas fases para qualquer demanda |
| Executável por pessoas com apoio de agentes de IA | Um fluxo em que a IA decide sozinha |

## Constituição

Princípios não negociáveis, checados pelos agentes a cada etapa e, quando possível, pelo `uxtospec check`. Num projeto, ficam em `.uxtospec/constitution.md`.

1. **Toda afirmação cita a evidência.** Sem origem, não é achado.
2. **O que não tem evidência vira pergunta ou hipótese, nunca fato.**
3. **Tudo rastreável por ID até a evidência.** Ver [traceability.md](traceability.md).
4. **Pessoas viram papéis.** Anonimização antes de qualquer arquivo processado.
5. **Fontes somente leitura.** O agente lê o `raw/` e nunca escreve nele.
6. **Fluxo antes de tela.** Nenhum protótipo antes do fluxo no mapa de processos.
7. **Fidelidade de comportamento, não de stack.** O protótipo respeita dados, permissões, estados e regras, em qualquer stack leve.
8. **Conhecimento fora do chat.** Tudo vira artefato versionado e revisado em pull request.
9. **O humano aprova.** A IA acelera; as decisões e o aceite são das pessoas.

Não confundir com os princípios de experiência de cada projeto (XP-NN, na Definição).

## Triagem: projeto e ciclo

O método funciona em dois níveis. **O projeto diz o que existe no método. A demanda diz quanto do método roda agora.**

- **Projeto**, perguntado uma vez no setup e gravado em `.uxtospec/config.yaml`: terreno (greenfield ou brownfield), escopo (sistema inteiro ou feature), tipo de projeto e destino da spec. Define quais fontes, artefatos e formatos de saída existem.
- **Demanda**, perguntada a cada ciclo e gravada em `cycles/<cycle>/cycle.yaml`: ajuste, nova funcionalidade, produto ou módulo novo, redesenho completo. Define quais etapas rodam, com que profundidade e quantas rodadas de validação.

A trilha de cada ciclo sai do cruzamento dos dois. Trocar a trilha sugerida exige uma decisão registrada. No greenfield, o primeiro ciclo é sempre "produto novo".

TODO(decisão): taxonomia de tamanho de projeto e calibração das trilhas. Rascunho:

| Demanda \ Projeto | Site ou vitrine | E-commerce | Sistema |
| --- | --- | --- | --- |
| Ajuste | Protótipo + validação curta | Protótipo + validação | Descoberta focada + protótipo + validação |
| Nova funcionalidade | Definição leve + protótipo | Definição + protótipo + validação | Todas as etapas, só na fatia |
| Produto ou módulo novo | Todas as etapas, leves | Todas as etapas | Todas as etapas |
| Redesenho completo | Não se aplica | Todas as etapas | Todas as etapas, com fatiamento obrigatório |

TODO(decisão): o escopo do projeto (sistema inteiro ou feature) e o tipo de demanda do ciclo se sobrepõem em parte. Confirmar se o escopo fica no projeto ou passa para o ciclo.

O conhecimento sobre o sistema não recomeça a cada demanda: fontes, achados, problemas, protótipo, spec e decisões acumulam. Um ajuste pedido seis meses depois já encontra tudo isso.

## As cinco etapas

```mermaid
flowchart LR
  subgraph D1["Primeiro diamante: o problema certo"]
    direction LR
    A["1. discover<br/>divergir"] --> B["2. define<br/>convergir"]
  end
  subgraph D2["Segundo diamante: a solução certa"]
    direction LR
    C["3. prototype<br/>divergir"] --> V["4. validate"] --> E["5. specify<br/>convergir"]
    V -- "problema 3–4" --> C
  end
  B --> C
```

| Etapa | Entra | Sai | Documento |
| --- | --- | --- | --- |
| **1. Descoberta** | Triagem e material bruto | `discover/discovery-report.md` | [01-discover.md](01-discover.md) |
| **2. Definição** | Relatório validado | `cycles/<cycle>/definition.md`, com escopo acordado | [02-define.md](02-define.md) |
| **3. Prototipação** | Definição e mapa de processos | Protótipo de cada fatia, publicado | [03-prototype.md](03-prototype.md) |
| **4. Validação** | Protótipo publicado | `findings.md` de cada rodada: aprovar ou refazer | [04-validate.md](04-validate.md) |
| **5. Especificação** | Fatia aprovada | `specify/<capability>/spec.md` + protótipo publicado | [05-specify.md](05-specify.md) |

A validação com usuários é a etapa mais importante do método.

## Decisões

Decisões que atravessam etapas ficam em `decisions/NNNN-<slug>.md`, no formato MADR: status, contexto e problema, opções consideradas, opção escolhida com o motivo, consequências e links para os IDs. Registrar sempre: escopo acordado, fatiamento, base visual, cada ajuste pós-teste que muda comportamento, cada exceção a um princípio de experiência e cada troca de trilha.

## Documentos

| Documento | Conteúdo |
| --- | --- |
| [folder-structure.md](folder-structure.md) | A árvore de pastas (contrato), convenções de nomes, bruto vs processado, idioma |
| [traceability.md](traceability.md) | IDs, linha de origem, anonimização e o `uxtospec check` |
| [01-discover.md](01-discover.md) a [05-specify.md](05-specify.md) | Uma etapa por arquivo |
| [../manifesto-notes.md](../manifesto-notes.md) | Notas para o manifesto, conforme surgem na prática |

## Pendências

Marcadas no texto como `TODO(decisão)`:

1. Stack base dos protótipos ([03-prototype.md](03-prototype.md#stack-base)).
2. Design system padrão do UXtoSpec ([03-prototype.md](03-prototype.md#design-system-padrão-do-uxtospec)).
3. Taxonomia de tamanho de projeto e trilhas (acima).
4. Coleta de dados de uso ([01-discover.md](01-discover.md#3-fontes)).
5. Formato de cada adaptador de destino ([05-specify.md](05-specify.md#saída-por-destino)).
6. Templates de `spec.md`, `behavior-record.md` e `spec-delta/` ([05-specify.md](05-specify.md#conteúdo-da-spec)).
7. Registro central de perguntas em aberto e a regra R → P e/ou V no `check` ([traceability.md](traceability.md#uxtospec-check)).
8. Escopo no projeto ou no ciclo (acima).
9. Proteção do `raw/` no Windows ([folder-structure.md](folder-structure.md#proteção-do-raw-contra-escrita)).
10. Nome canônico dos campos dos itens (`Origem:` ou `Origin:`) ([traceability.md](traceability.md#formato-de-um-item)).
