# 0005. Conta única do gestor, com sessão em cookie e guard global

- **Status:** Aceita
- **Data:** 2026-09 (registrada em 2026-12-02)

## Contexto

Quem usa o sistema é o gestor. Técnicos não têm login nem app: aparecem como dado (responsável, alvo, nome no problema), como diz o [project-context.md](../project-context.md).

## Decisão

Uma conta só, `gestor@local`, com senha argon2 vinda de `GESTOR_PASSWORD`. Sessão por cookie HttpOnly com token aleatório guardado por hash, 7 dias. Um guard global protege todas as rotas, e só `@Public()` libera.

## Consequências

- Sem gestão de usuários, papéis ou convites: o MVP fica simples e sem conflito de edição.
- Trocar `GESTOR_PASSWORD` e reiniciar derruba todas as sessões.
- Acesso de terceiros (equipe, IA) precisa de caminhos próprios: o [link público do RP](0008-rp-publico-por-link-secreto.md) e o [MCP com OAuth](0007-servidor-mcp-com-oauth.md).
- Se um dia houver mais de um usuário, este módulo muda bastante *(inferido)*.

## Evidência no código

`apps/api/src/identity/`, `apps/api/src/http/cookies.ts`, `APP_GUARD` em `app.module.ts`. Regras em [Identidade](../regras/identidade.md).
