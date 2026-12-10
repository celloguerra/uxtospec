# Passo 5: Artefatos e relatório de descoberta

Produz os artefatos em `discover/artifacts/` e o entregável da etapa, `discover/discovery-report.md`, a partir dos modelos em `.uxtospec/templates/discover/`.

## Pré-requisitos

- Fontes processadas ou marcadas como indisponíveis.
- Mapa de divergências validado.
- Os achados que o relatório vai citar estão `active`. Liste os que ainda estão em `draft` e peça a revisão antes.

## 5a. Artefatos

Um arquivo por artefato, todos com origem por ID. Proponha à pessoa quais fazem sentido para o projeto:

- `artifacts/affinity-map.md`: agrupamento dos achados por afinidade, com o nome de cada grupo e os F que ele reúne.
- `artifacts/current-journey.md`: a jornada atual, passo a passo, com as dores de cada passo citando os achados.
- `artifacts/personas/PER-NN.md` (`uxtospec next-id PER`): personas ou jobs to be done, cada uma apoiada em achados de mais de um participante. Persona sem evidência é hipótese.

## 5b. Relatório

O equivalente ao brief do BMAD. Seções:

1. **Objetivo e perguntas da descoberta**, do briefing, com a resposta curta a cada pergunta (ou a lacuna).
2. **Cobertura das fontes:** uma linha por fonte ativa: processada, parcial ou indisponível (com o motivo), número de achados.
3. **Dores priorizadas:** as dores mais fortes, cada uma citando os achados e divergências que a sustentam. Critério de força: quantas fontes confirmam, frequência (tickets, dados de uso) e impacto relatado.
4. **Divergências:** resumo por classe, com as regras escondidas em destaque.
5. **Artefatos:** links para `artifacts/`.
6. **Lacunas e hipóteses:** o que ainda não se sabe (`Q-NN`, com o público: negócio, desenvolvimento ou usuários) e o que se supõe (`H-NN`, com o que precisaria ser verdade e como verificar).

Tudo cita IDs. Nada entra sem origem.

## Validação

1. Rode `uxtospec check`: nenhum erro, e nenhum aviso de item citando achado em `draft`.
2. Repasse o critério de saída da etapa (em `discover.md`).
3. Peça a validação do designer. Validado, registre no cabeçalho: `Validado: <data> por <papel>`.
