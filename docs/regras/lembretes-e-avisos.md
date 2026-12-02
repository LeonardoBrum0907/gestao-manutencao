# Lembretes e avisos no celular (`lembrete`, `aviso`)

Lembretes de tarefa disparados por Web Push, e a inscrição dos aparelhos que recebem os avisos.

## Onde fica

- `apps/api/src/lembrete/domain/{reminder-input,reminder-schedule,reminder-message}.ts` (com specs)
- `apps/api/src/lembrete/application/task-reminders.ts`, `reminder-dispatch.ts`; `lembrete/infra/reminder-clock.ts`
- `apps/api/src/aviso/domain/push-subscription.ts`, `push-message.ts`; `aviso/application/push-devices.ts`; `aviso/infra/web-push.sender.ts`
- `packages/shared/src/reminder.ts`; chaves em `apps/api/src/env.ts` (`readVapidKeys`)

## Regras: lembretes

- Só tarefa tem lembrete, até 5 por tarefa (`MAX_REMINDERS_PER_TASK`). Tipos: `at` (data e hora fixa) e `before` (minutos antes do prazo).
- Prazo sem horário: o `before` toca às 7h do dia ou da véspera. `before` sem prazo não toca.
- O relógio confere a cada 1 minuto (`TICK_MS`).
- Tarefa que se repete: cada vez da série é uma tarefa com os próprios lembretes, criada à 0h do dia do prazo da anterior (ver [Registro](registro.md)). Por isso o "antes" de até 1 dia toca em toda vez da série; mais que isso pode cair antes de a vez nascer *(inferido)*.
- Toca uma vez por hora-alvo (`sentFor`); se o prazo mudar depois do toque, toca de novo na hora nova.
- Não toca o que já tinha passado quando o lembrete foi criado (folga de 1 min) nem o que passou há mais de 3 h, por exemplo com a API parada (`dueFireAt`, `LATE_REMINDER_LIMIT_MS`).
- "Adiar 1 h" empurra o toque 1 h (`SNOOZE_MS`). Botões da notificação: Concluir e Adiar 1 h.
- Sem aparelho inscrito ou sem chaves VAPID, o lembrete conta como tocado, para não repetir. Erro inesperado no envio não marca o toque.
- Título da notificação: a primeira linha da tarefa, até 80 caracteres.

## Regras: avisos (Web Push)

- Endpoint da inscrição precisa ser https e ter até 2048 caracteres; chaves base64url até 200 caracteres; rótulo cortado em 120.
- Inscrever o mesmo endpoint de novo não duplica o aparelho.
- Sem as chaves VAPID, inscrever e enviar respondem 503, mas a API sobe.
- As duas chaves VAPID vêm juntas ou nenhuma, com tamanho validado. O subject começa com `https:` ou `mailto:`; padrão é `PUBLIC_URL` quando é https.
- O push vive 1 h (TTL 3600). Resposta 404 ou 410 apaga a inscrição; outras falhas mantêm o aparelho.
- Trocar o par de chaves desliga os aparelhos inscritos.

## Relacionados

- [ADR 0009: Web Push e relógio interno](../adr/0009-web-push-e-lembretes-por-relogio-interno.md)
- [Registro](registro.md) (tarefa de prioridade alta ganha "1 h antes")
