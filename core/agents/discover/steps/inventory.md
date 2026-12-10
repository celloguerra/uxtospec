# Passo 2: Inventário do sistema

Produz `discover/system-inventory.md`, a partir do modelo `.uxtospec/templates/discover/system-inventory.md`. É o mapa onde todos os achados se encaixam.

## O que entra

- **Módulos**, cada um com um nome curto e estável. Os achados usam esses nomes no campo `Módulo:`.
- **Telas e fluxos principais** de cada módulo.
- **Perfis de usuário** e a matriz **perfis × módulos**: quem usa o quê.
- Para cada módulo, um link para as notas técnicas da fonte `code/` (`discover/sources/code/processed/`), quando existirem.

## O que não entra

Stack, banco, tabelas e integrações: isso fica nas notas da fonte `code/`. O inventário é lido por quem desenha e valida.

## Como fazer

1. Comece pelo briefing e pelo que a pessoa sabe. Pergunte pelos módulos e perfis.
2. Se `code/` ou `documentation/` já foram processados, use os achados (rotas, menus, permissões, manuais) e cite-os.
3. **Greenfield:** o inventário descreve a solução atual (planilha, papel, processo manual, outro sistema), a partir da fonte `current-solution/`, e o que se espera do produto.
4. Mantenha o inventário vivo: quando uma fonte nova revelar um módulo ou perfil, proponha a atualização.

## Validação

Mostre o inventário e peça o aceite. Validado, registre no cabeçalho: `Validado: <data> por <papel>`.
