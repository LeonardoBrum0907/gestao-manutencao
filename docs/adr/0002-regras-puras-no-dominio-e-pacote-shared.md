# 0002. Regras como funções puras testadas, com o pacote `shared` entre API e web

- **Status:** Aceita
- **Data:** 2026-09 (registrada em 2026-12-02)

## Contexto

As regras do domínio (o que pode ser excluído, como ler um RP colado do WhatsApp, quando um lembrete toca) são o que não pode quebrar. Testar regra misturada com banco e HTTP é lento e frágil.

## Decisão

Regras vivem como funções puras em `domain/`, com `*.spec.ts` ao lado, rodando com `tsx --test` por um comando só (`pnpm test`). I/O é trocado por fakes com nome (`fake-reminder-store.ts`, `fake-rp-stores.ts`, `fake-task-repeat-store.ts`). Constantes e regras que API e web usam juntos vão para `packages/shared`.

## Consequências

- Os testes descrevem o comportamento esperado e servem de documentação viva; os arquivos de [regras](../README.md) citam as funções.
- O leitor de RP é testado com relatórios reais como fixtures.
- Mudança no `shared` exige build e teste dos dois lados.

## Evidência no código

`apps/api/src/*/domain/*.spec.ts`, `packages/shared/src`, seção "Testes" do `AGENTS.md`.
