# Passo 1: Briefing

Produz `discover/briefing.md`, a partir do modelo `.uxtospec/templates/discover/briefing.md`.

Sem briefing, a análise das fontes não prioriza nada. É o primeiro passo, e não depende de nenhuma fonte processada.

## Como fazer

1. Entreviste a pessoa, uma pergunta por vez, e escreva com as palavras dela:
   - Por que o projeto existe? Qual é o objetivo de negócio?
   - Quais perguntas a descoberta precisa responder? (Peça de 3 a 7, concretas.)
   - O que está fora do escopo?
   - Quem são os stakeholders? (Como papéis, nunca nomes.)
   - Quais são as restrições: prazo, tecnologia, regulação, orçamento, acesso a usuários?
   - Quais fontes existem e quais não existem? (Compare com as fontes ativas no `config.yaml`.)
2. Se ela já tiver um documento de briefing, peça para importar em `documentation/` e use como ponto de partida, citando-o.
3. O que ela não souber responder vira pergunta (`Q-NN`) na seção "Perguntas em aberto".

## Validação

Mostre o briefing e peça o aceite. Validado, registre no cabeçalho: `Validado: <data> por <papel>`.
