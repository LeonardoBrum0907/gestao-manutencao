# 0012. Registro e RP sem chave estrangeira para fábrica e linha

- **Status:** Aceita
- **Data:** registrada em 2026-12-02 (achado no PR #152)

## Contexto

Registro e RP guardam `factoryId` e `lineId` sem chave estrangeira no banco. O motivo original não está escrito; o efeito foi achado na conferência dos vínculos do PR #152: a linha ou a fábrica podia sair do cadastro e os registros ligados não salvavam mais ("Linha não encontrada").

## Decisão

Manter as colunas sem chave estrangeira e proteger na regra de exclusão: fábrica ou linha com registros ou RPs apontando não sai (`assertNoLaunches`). A alternativa oferecida ao gestor é tirar de uso pelo status.

## Consequências

- A integridade depende do código: qualquer caminho novo de exclusão precisa chamar a mesma conferência.
- Pôr a chave estrangeira depois exige migração que só acrescenta e limpeza dos órfãos antes ([ADR 0004](0004-migracoes-so-acrescentam.md)).

## Evidência no código

`apps/api/src/cadastro/domain/launch-removal.ts`. Regras em [Cadastro](../regras/cadastro.md).
