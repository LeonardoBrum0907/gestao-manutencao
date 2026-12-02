# 0009. Web Push direto com VAPID e lembretes por relógio interno

- **Status:** Aceita
- **Data:** 2026-10-14 (migração `push_devices`, registrada em 2026-12-02)

## Contexto

O gestor precisa de lembretes no celular das tarefas com prazo, sem instalar app de loja.

## Decisão

Web Push direto do servidor para o serviço de push do navegador, com chaves VAPID próprias. Um relógio interno na API confere a cada minuto quais lembretes devem tocar.

## Consequências

- Funciona no Android com Chrome e no iPhone com o app na Tela de Início, sem serviço intermediário.
- Trocar o par de chaves desliga os aparelhos inscritos.
- Lembrete que passou há mais de 3 h (API parada) não toca mais.
- Com mais de uma instância da API, o relógio rodaria duplicado *(inferido)*: ver [ADR 0010](0010-estado-em-memoria-com-instancia-unica.md).

## Evidência no código

`apps/api/src/aviso/`, `apps/api/src/lembrete/` (`infra/reminder-clock.ts`). Regras em [Lembretes e avisos](../regras/lembretes-e-avisos.md).
