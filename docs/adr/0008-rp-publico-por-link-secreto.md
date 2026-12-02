# 0008. Acesso público ao RP por link secreto, com limite global

- **Status:** Aceita
- **Data:** 2026-10-18 (migração `public_rp`, registrada em 2026-12-02)

## Contexto

Os RPs são escritos pela equipe e avaliados pelos supervisores, que não têm login ([ADR 0005](0005-conta-unica-do-gestor-com-cookie.md)). Criar contas para todos fugiria do desenho do sistema.

## Decisão

Uma página pública sem login, aberta por códigos secretos: um link de equipe (só um ativo) e um link por supervisor. A página vê só os RPs de origem pública e esconde os campos do coordenador. As gravações têm limite global em memória (30 criações e 120 alterações por hora), porque atrás da Vercel e do proxy o IP é sempre o do proxy.

## Consequências

- A equipe lança RP sem conta e o supervisor avalia pelo próprio link.
- Quem tem o link tem o acesso: trocar o link é a forma de revogar.
- O limite global pode barrar uso legítimo num pico; reinício da API zera o contador.

## Evidência no código

`apps/api/src/rp-publico/`. Regras em [RP público](../regras/rp-publico.md).
