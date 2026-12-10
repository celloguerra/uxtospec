# Etapa 4: Validação com usuários (`cycles/<cycle>/validate/`)

**A etapa mais importante do método.** O usuário usa o protótipo de verdade, e a resposta dele decide se a fatia segue ou volta.

- **Entrada:** o protótipo da fatia, publicado.
- **Saída:** `findings.md` de cada rodada, com a decisão: aprovar ou refazer.

A base é o teste de usabilidade moderado (Nielsen Norman Group, ISO 9241-11), trabalhado em rodadas curtas, como no método RITE: corrigir o problema assim que ele aparece e testar a correção com novos participantes.

## Rodadas

Cada rodada é uma pasta que nunca é sobrescrita: `cycles/<cycle>/validate/<slice>/round-NN/`.

| Arquivo | Conteúdo |
| --- | --- |
| `round.yaml` | URL testada, commit e tag do protótipo (`proto/<cycle>/<slice>/rNN`), datas, participantes (U-NN) |
| `research-questions.md` | Perguntas de pesquisa derivadas do problema da fatia |
| `test-protocol.md` | Tarefas, roteiro de think-aloud, questionário final |
| `sessions/raw/` | Gravações (tela e voz) e anotações. Local, nunca sobe |
| `sessions/processed/` | Uma síntese anonimizada por sessão |
| `findings.md` | Achados `V-NNN` com severidade e a decisão da rodada |
| `changes.md` | O que muda no protótipo para a próxima rodada e por quê (V → DEC) |

O `round.yaml` com commit e URL é o que permite à spec dizer o que mudou depois do teste e por quê. A versão testada continua acessível pela tag e pela URL de preview, mesmo depois das mudanças.

## Passos

1. **Publicação.** Marcar o commit com a tag da rodada e registrar a URL de preview no `round.yaml`.
2. **Perguntas de pesquisa.** Derivadas do problema da fatia. Exemplo: "o usuário conclui este processo sem ajuda?".
3. **Sessão acompanhada.** Um moderador acompanha o usuário enquanto ele usa o protótipo, com tarefas baseadas nos processos da fatia. O usuário pensa em voz alta (think-aloud) e o moderador fica neutro, sem conduzir. O painel do moderador leva o participante direto a uma exceção quando a tarefa pede. A sessão pode ser gravada, e um questionário fecha a entrevista.
4. **Processamento.** Gravação e transcrição seguem a lógica da descoberta: o bruto fica local (importado pela CLI), o processado é anonimizado e cada achado aponta sua origem.
5. **Decisão.** Depois das sessões, a avaliação começa simples: o que funcionou, o que não funcionou e se a fatia resolveu o problema definido para ela.

## Severidade

Cada problema recebe uma nota na escala 0–4 de Nielsen. A escala serve para priorizar, não para pontuar.

| Nota | Significado | Ação |
| --- | --- | --- |
| 0 | Não é problema de usabilidade | Registrar e não agir |
| 1 | Cosmético | Corrigir se sobrar tempo |
| 2 | Menor | Prioridade baixa |
| 3 | Maior | Prioridade alta. Bloqueia a aprovação da fatia |
| 4 | Catastrófico | Corrigir antes de seguir. Bloqueia a aprovação da fatia |

A nota de um avaliador sozinho é pouco confiável. Notas 3 e 4 pedem pelo menos dois avaliadores. Um agente de IA pode ser o segundo, com a nota marcada como tal.

A mesma escala vale para os achados da avaliação heurística na descoberta (F-HEU).

## Regra de decisão

- **Sobrou algum problema 3 ou 4:** a fatia volta para o protótipo. O `changes.md` registra o que muda, e uma nova rodada começa.
- **Nenhum problema 3 ou 4, e a fatia resolveu o problema definido para ela:** a fatia está aprovada e segue para a especificação.

Ajuste que muda comportamento vira decisão em `decisions/`. Ajuste cosmético fica só no `changes.md`.

O fatiamento só define qual problema cada fatia resolve. Critérios de aprovação mais formais podem vir com o amadurecimento do método: recrutamento por perfil (cerca de cinco participantes por perfil), métricas por tarefa (sucesso, erros, tempo, SEQ), SUS e teste piloto.

## Critério de saída

- A última rodada não tem problema 3 ou 4 em aberto.
- A fatia resolveu o problema definido no `slices/<slice>.md`.
- Toda mudança de comportamento entre rodadas tem decisão registrada.
