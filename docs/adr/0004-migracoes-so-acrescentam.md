# 0004. Migrações só acrescentam; remover leva dois PRs

- **Status:** Aceita
- **Data:** 2026-10 (registrada em 2026-12-02)

## Contexto

As migrações rodam no boot da API. Se um deploy falha, o código anterior volta a rodar, mas o banco não volta. A versão anterior precisa funcionar no banco novo.

## Decisão

Migração nova só cria tabela, coluna opcional (ou com default) ou índice. Remover ou renomear coluna ou tabela vira dois PRs: primeiro o código para de usar, depois, em outro deploy, a migração remove.

## Consequências

- Deploy e volta para a versão anterior sem quebrar o banco.
- Colunas mortas ficam um tempo no schema, registradas em [legacy-notes.md](../legacy-notes.md) (por exemplo `Member.position` e `Rp.problemRecordId`).
- O [AGENTS.md](../../AGENTS.md) pede para perguntar antes de mexer em `apps/api/prisma`.

## Evidência no código

Seção "Migrações só acrescentam" do `AGENTS.md`, `apps/api/docker-entrypoint.sh`, `apps/api/prisma/migrations`.
