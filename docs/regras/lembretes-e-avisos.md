# Lembretes e avisos no celular (`lembrete`, `aviso`)

Lembretes de tarefa disparados por Web Push, e a inscrição dos aparelhos que recebem os avisos.

## Onde fica

- `apps/api/src/lembrete/domain/{reminder-input,reminder-schedule,reminder-message}.ts` (com specs)
- `apps/api/src/lembrete/application/task-reminders.ts`, `reminder-dispatch.ts`; `lembrete/infra/reminder-clock.ts`
- `apps/api/src/aviso/domain/push-subscription.ts`, `push-message.ts`; `aviso/application/push-devices.ts`; `aviso/infra/web-push.sender.ts`
- `packages/shared/src/reminder.ts`, `reminder-fit.ts`; chaves em `apps/api/src/env.ts` (`readVapidKeys`)

## Regras: lembretes

- Só tarefa tem lembrete, até 5 por tarefa (`MAX_REMINDERS_PER_TASK`). Tipos: `at` (data e hora fixa) e `before` (minutos antes do prazo).
- Prazo sem horário: o `before` toca às 7h do dia ou da véspera. `before` sem prazo não toca.
- O relógio confere a cada 1 minuto (`TICK_MS`).
- Lembrete novo precisa tocar (`reminderMisfit` no shared, `assertReminderFits` na API, que responde 400 com a mensagem): recusa o que tocaria num horário que já passou (folga de 1 min, `REMINDER_PAST_SLACK_MS`), por exemplo 2 h antes de um prazo hoje às 15h pedido às 14h. "Antes do prazo" sem prazo ainda é aceito: toca quando houver prazo.
- Na tarefa que se repete, o que já passou nesta vez é aceito se tocar na próxima: hoje não toca (o relógio não toca hora anterior à criação do lembrete, `dueFireAt`) e começa quando a tarefa rolar. Ex.: tarefa de todo dia às 14:30, "15 min antes" pedido às 17h toca amanhã às 14:15. Sem repetição, ou no fim da série, continua recusado. `reminderFirstFire` dá o primeiro toque de verdade.
- Na tarefa que se repete, recusa também o lembrete que, na vez seguinte, tocaria antes da 0h que fecha o dia do prazo atual: até essa 0h a vez atual segue aberta, então ele nunca tocaria depois que ela rola. Ex.: tarefa de todo dia às 8h aceita até 8 h antes, mas não "1 dia antes"; toda semana aceita "1 dia antes". A conta olha só a vez seguinte da regra.
- Na tela, prazo, horário, repetição e lembretes ficam juntos no bloco "Quando" (`apps/web/src/modules/registro/ui/when-sheet.tsx`): uma linha de resumo ("Hoje às 14:30 · Repete todo dia · Lembrete 15 min antes", `whenSummary`; depois que o prazo de hoje passou numa tarefa que se repete, acrescenta "Próxima: amanhã às 14:30") que abre uma folha de baixo e grava tudo no Pronto. Vale no cartão de adicionar tarefa (a tarefa já nasce com repetição e lembretes) e na ficha.
- Na folha, o atalho que não serve fica cinza com "Já passou" ou "Cai na vez anterior"; em "Outro dia e horário", o aviso explica e o Adicionar fica desligado. O atalho que pula hoje mostra a hora da próxima vez, com o aviso "Hoje já passou: começa na próxima vez." (`skipNote`), e o lembrete gravado mostra o próximo toque.
- A regra vale ao criar o lembrete. Mudar o prazo ou a repetição depois não apaga lembretes que deixaram de servir; eles só não tocam.
- Tarefa que se repete e ninguém conclui rola à 0h para o próximo dia (ver [Registro](registro.md)); como o prazo mudou, o lembrete toca de novo na hora nova.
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
