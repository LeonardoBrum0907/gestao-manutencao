# Chamado e ocorrência do turno (`turno`)

O atendimento do turno (chamado: o que parou e quem atendeu) e a ocorrência, os dois gravados como registro do tipo problema.

## Onde fica

- `apps/api/src/turno/domain/shift.ts` (com spec)
- `apps/api/src/turno/application/chamados.ts`, `note-ocorrencia.ts`, `parse-shift.ts`
- `apps/api/src/ports/problem-log.ts` (porta implementada pelo [registro](registro.md))

## Regras

- Chamado é um registro `problem` com origem `chamado`; ocorrência, com origem `ocorrencia`. A escrita passa pela porta `ProblemLogPort`.
- Abrir chamado (`openChamado`): texto obrigatório; linha cadastrada ou texto livre, nunca os dois; máquina pede linha; técnicos sem repetição.
- O fechamento não pode ser antes da abertura; a duração em minutos é calculada (`durationOf`).
- A máquina precisa ser da linha do chamado, salvo se o chamado já tinha essa máquina gravada (`assertChamadoMachine` com `keepsSavedPlace`).
- O número do chamado no dia é o maior já usado + 1 (`nextDayNumber`), porque os antigos foram digitados à mão.
- Turno: `first`, `second` ou `third`.
- "Gerar pendência" cria uma tarefa com `chamadoId` e texto obrigatório (`chamadoTask`); essa tarefa não troca de tipo.
- Um chamado tem no máximo um RP ([RP](rp.md)).
- A ocorrência exige fábrica, linha em texto e descrição (`noteOcorrencia`).

## Relacionados

- [Registro](registro.md)
- [Dashboard](dashboard.md) (duração média, Pareto, reincidência)
