# Registros e pendências (`registro`)

Os registros do gestor (tarefa, observação, problema e entrada rápida), com checklist, agenda, repetição e anexos.

## Onde fica

- `apps/api/src/registro/domain/{capture,sheets,retype,board,follow-up,agenda-day,completion,registros-scope,member-feedback,priority-reminders,task-repeat-next,record-removal,shift-problem}.ts`
- `apps/api/src/registro/application/records.ts`, `task-repeats.ts`
- `apps/api/src/registro/infra/record.repository.ts`, `attachment.storage.ts`
- Constantes em `packages/shared/src/index.ts`

## Regras

### Tipos, status e origens
- Tipos: `task`, `feedback`, `problem`, `entry`. Status: `open`, `in_progress`, `done`. Origens: `inbox`, `chamado`, `ocorrencia`, `rp`, `ficha`.
- Na tela, o `feedback` de Registros se chama **Observação**; **Feedback** é o que o gestor grava na ficha do colaborador (origem `ficha`, `memberFeedbackRecord`).
- Captura (`captureRecord`): texto obrigatório, tipo válido; tom só existe em feedback. Nasce `open`, origem `inbox`.
- Ficam fora de Registros, do Dashboard e das pendências as origens `chamado`, `rp` e `ficha` (`OUTSIDE_REGISTROS`, `inRegistros` em `registros-scope.ts`).

### Fichas por tipo (`sheets.ts`)
- Cada ficha limpa os campos que não são do seu tipo.
- No problema, a linha é a cadastrada ou um texto livre, nunca os dois.
- Só o problema de origem `inbox` se edita pela ficha de Registros; os outros mudam pelo chamado, pela ocorrência ou pelo RP.

### Troca de tipo (`retype.ts`)
- Só troca de tipo o que tem origem `inbox`. Nunca o que veio da ficha, a tarefa gerada de chamado ou o registro com anexo.
- Ao virar feedback ou entrada, "em andamento" volta para aberto.

### Checklist (`board.ts`)
- Só tarefa tem prazo.
- Problema de origem `rp` não muda de status pelo checklist (fecha pelo RP).
- A ordem arrastada pelo gestor vem primeiro; depois prazo e, por fim, o mais recente (`compareBoard`).
- Concluída some do checklist depois de 7 dias; feedback concluído, depois de 30.

### Prazos (`follow-up.ts`, `board.ts`)
- Tudo no fuso do gestor.
- Tarefa concluída nunca conta como vencida nem como "vence hoje" (`matchesFollowUp`).
- Arrastar para Hoje ou Próximos dias põe o prazo ao meio-dia (`boardDueAt`). Mover na Agenda mantém o horário; sem prazo anterior, meio-dia (`dueAtOnDay`). Dia inexistente é recusado.

### Conclusão e repetição
- Concluir grava `completedAt` só se estiver vazio; reabrir apaga (`completionWrite`).
- Tarefa repetida: ao concluir nasce a próxima, com o mesmo texto, local, responsável, prioridade e lembretes, e prazo no próximo dia da regra (`nextTask`). O lembrete "antes" acompanha o prazo; o "fixo" anda os mesmos dias; anexos não passam.
- Reabrir a concluída apaga a próxima que ninguém começou (`TaskRepeats.afterSave`).
- `repeatOfId @unique` impede duas próximas por conclusões simultâneas.

### Lembretes, anexos e exclusão
- Tarefa que vira prioridade alta e não tem lembrete ganha "1 h antes" (`priorityReminders`). Ver [Lembretes e avisos](lembretes-e-avisos.md).
- Anexo só em tarefa, até 10 MB.
- Excluir um registro nunca é bloqueado; a API só devolve avisos (`recordRemovalWarnings`). Problema que veio de RP leva o RP junto; pendências e RP gerados de um chamado perdem a ligação; anexos são apagados.

## Relacionados

- [Turno](turno.md) (chamado e ocorrência gravados como problema)
- [RP](rp.md)
- [Avaliação](avaliacao.md) (feedback da ficha)
