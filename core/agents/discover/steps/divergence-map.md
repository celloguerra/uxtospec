# Passo 4: Mapa de divergências

Produz `discover/divergence-map.md`, a partir do modelo `.uxtospec/templates/discover/divergence-map.md`. É a triangulação: o código mostra o que o sistema faz, a documentação o que deveria fazer, as conversas o que as pessoas vivem, os tickets e os dados o que de fato dói.

## Pré-requisitos

- Pelo menos duas fontes processadas.
- Achados revisados: use os achados `active`. Se precisar citar um achado ainda em `draft`, avise a pessoa: o `check` vai apontar.

## Como fazer

1. Agrupe os achados por tema: módulo, regra de negócio, fluxo ou dor.
2. Para cada tema com achados de duas ou mais fontes, compare e registre uma divergência `D-NNN` (`uxtospec next-id D`):

```markdown
### D-004 — Reaprovação ao mudar o centro de custo

Classe: hidden-rule
Destino: problema
Status: draft

O código obriga nova aprovação quando o centro de custo muda; nenhum manual registra isso, e os usuários vivem como retrabalho.

Origem: F-COD-031, F-DOC-007, F-INT-012
```

3. **Classe** (obrigatória):
   - `aligned`: as fontes concordam. Registre também: mostra o que foi confirmado por mais de uma fonte.
   - `gap`: a regra existe numa fonte e falta em outra.
   - `conflict`: as fontes dizem coisas diferentes.
   - `hidden-rule`: o sistema faz algo que nenhuma documentação nem fala registra. É o achado mais valioso do brownfield: destaque.
4. **Destino:** `problema` (vai virar P na Definição), `pergunta` (crie um `Q-NN` dirigido a negócio, desenvolvimento ou usuários), `requisito` (comportamento a preservar, direto para a spec) ou `registro` (só documentado).
5. Comece pelos temas do briefing e pelas regras escondidas.

## Validação

Mostre um resumo: quantas divergências por classe, as regras escondidas e as perguntas criadas. Peça a revisão. A pessoa promove as divergências aprovadas para `Status: active`.
