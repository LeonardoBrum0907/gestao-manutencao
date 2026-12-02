# Login e sessão do gestor (`identity`)

Login da conta única do gestor e sessão por cookie. Técnicos e supervisores não têm login.

> O [AGENTS.md](../../AGENTS.md) pede para parar e perguntar antes de mexer neste módulo.

## Onde fica

- `apps/api/src/identity/domain/gestor-account.ts`, `session-token.ts`
- `apps/api/src/identity/application/login.ts`, `seed-gestor.ts`, `current-session.ts`, `logout.ts`
- `apps/api/src/identity/http/session.guard.ts`, `apps/api/src/http/cookies.ts`, `apps/api/src/http/public.ts`
- `apps/api/src/identity/infra/session.cache.ts`, `password.hasher.ts`

## Regras

- Há uma conta só, `gestor@local`. O login recusa qualquer outro e-mail, mesmo com a senha certa (`Login.execute`).
- Senha guardada com argon2.
- O token de sessão tem 32 bytes aleatórios; no banco fica só o hash `sha256(SESSION_SECRET:token)` (`session-token.ts`).
- A sessão vale 7 dias (`SESSION_TTL_MS`). As vencidas são apagadas a cada login.
- Cookie `session`: HttpOnly, `Path=/`, `SameSite=Lax`, e `Secure` só com `COOKIE_SECURE=true`.
- Um guard global (`APP_GUARD` com `SessionGuard`) protege todas as rotas. Só `@Public()` libera: hoje health, o controller de sessão e o controller público de RP ([RP público](rp-publico.md)).
- No boot (`SeedGestor`): cria o gestor se faltar, com `GESTOR_PASSWORD` ou a senha padrão. Se `GESTOR_PASSWORD` mudou, troca a senha e derruba todas as sessões.
- Cache de sessão em memória (`SessionCache`): 30 s, até 500 entradas, limpo no logout para a sessão encerrada parar na hora.

## Relacionados

- [ADR 0005: conta única do gestor](../adr/0005-conta-unica-do-gestor-com-cookie.md)
- [MCP](mcp.md) (login OAuth com a mesma senha)
