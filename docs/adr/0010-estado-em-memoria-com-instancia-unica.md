# 0010. Estado em memória, pressupondo uma instância da API

- **Status:** Aceita
- **Data:** registrada em 2026-12-02 *(decisão inferida do código)*

## Contexto

O sistema tem um usuário e uma instância da API. Guardar estado curto num serviço externo (Redis, por exemplo) seria mais uma peça para operar.

## Decisão

Alguns estados ficam na memória do processo: cache de sessão (30 s), limitador de gravações da página pública, códigos de autorização do OAuth, trava de tentativas de login do MCP e o relógio de lembretes.

## Consequências

- Menos infraestrutura.
- Reiniciar a API zera esses estados (por exemplo, a trava de login e os códigos OAuth pendentes).
- Escalar para mais de uma instância exige rever cada um deles: limites deixariam de ser globais e lembretes poderiam tocar duas vezes *(inferido)*.

## Evidência no código

`identity/infra/session.cache.ts`, `rp-publico/domain/write-limiter.ts`, `mcp/domain/authorization-codes.ts`, `mcp/domain/login-attempts.ts`, `lembrete/infra/reminder-clock.ts`.
