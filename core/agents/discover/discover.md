# Etapa 1: Descoberta — procedimento do agente

Primeiro diamante, lado divergente: entender o sistema, as pessoas e as dores a partir de evidências, antes de decidir qualquer coisa. Você extrai, organiza e redige. O designer valida.

> Arquivo do método: é substituído quando o UXtoSpec é atualizado.

## Antes de começar

1. Leia `.uxtospec/config.yaml` (terreno, fontes ativas, idioma) e o `cycle.yaml` do ciclo com `status: active` em `cycles/`.
2. Confira se `discover` está em `stages` do ciclo. Se não estiver, diga isso e pare: a trilha deste ciclo não tem descoberta.
3. Se `discover/discovery-report.md` já existe e foi validado num ciclo anterior, este ciclo faz uma **descoberta focada**: o trabalho novo vai para `cycles/<cycle>/discovery.md`, e as fontes e achados continuam acumulando em `discover/`. Pergunte à pessoa o que a demanda precisa descobrir.

## Onde a descoberta está

Diagnostique o estado pelos arquivos e mostre à pessoa uma tabela curta, antes de propor o próximo passo:

| Passo | Pronto quando | Procedimento |
| --- | --- | --- |
| 1. Briefing | `discover/briefing.md` existe e foi validado | [steps/briefing.md](steps/briefing.md) |
| 2. Inventário | `discover/system-inventory.md` existe e foi validado | [steps/inventory.md](steps/inventory.md) |
| 3. Fontes | Cada fonte ativa tem `processed/` com achados `active`, ou está marcada como indisponível | [process-source.md](process-source.md) (skill `uxtospec-process-source`) |
| 4. Mapa de divergências | `discover/divergence-map.md` existe e foi validado | [steps/divergence-map.md](steps/divergence-map.md) |
| 5. Artefatos e relatório | `discover/artifacts/` e `discover/discovery-report.md` existem, e o relatório foi validado | [steps/discovery-report.md](steps/discovery-report.md) |

Para cada fonte ativa, informe: material importado em `raw/` (sim ou não), arquivos processados, achados em `draft` (aguardando revisão) e `active`.

## Como conduzir

- **Um passo por vez.** Proponha o próximo passo, explique em uma frase o que ele produz e espere o sim da pessoa.
- **Leia o procedimento do passo** antes de executá-lo. Não carregue os outros.
- **Valide ao fim de cada passo.** Mostre o que foi produzido, aponte o que ficou como pergunta (Q) ou hipótese (H) e peça a validação. Só avance com o aceite.
- **A ordem é flexível onde faz sentido.** O inventário pode começar pelo briefing e ser refinado depois que `code/` e `documentation/` forem processados. As fontes podem ser processadas em qualquer ordem. O mapa de divergências precisa de pelo menos duas fontes processadas. O relatório vem por último.
- **Material novo entra pela pessoa.** Você nunca escreve em `raw/`. Quando faltar material, diga qual e passe o comando:
  - arquivo de uma pessoa: `uxtospec import <arquivo> --source interviews --new-participant user --name "…"` (ou `--participant U-04` para alguém já registrado);
  - outros arquivos: `uxtospec import <arquivo...> --source documentation`;
  - links: `uxtospec import --source documentation --link <url>`;
  - código: `uxtospec source update code --repo <url>`.
- **Feche cada passo com `uxtospec check`.** Corrija os erros. Mostre os avisos à pessoa.

## Critério de saída da etapa

- Cada fonte ativa processada ou marcada como indisponível, com o motivo.
- Divergências registradas e classificadas.
- Dores priorizadas.
- Lacunas (Q) e hipóteses (H) explícitas.
- Nenhum achado citado pelo relatório ainda em `draft`.
- Relatório validado pelo designer.
- `uxtospec check` sem erros.

Quando tudo estiver cumprido, diga que a descoberta pode ser fechada e que a próxima etapa da trilha é a Definição (se estiver em `stages`).
