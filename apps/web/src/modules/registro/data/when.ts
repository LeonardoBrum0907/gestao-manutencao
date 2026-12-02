import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { RecordDto, RecordPriority, TaskReminderBody, TaskReminderDto } from "@manutencao/shared";
import { api } from "../../../app/http";
import { sheetBody } from "../model/record-sheet";
import { reminderChanges, whenDue, whenDueChanged, type WhenDraft } from "../model/when";

// Gravação do bloco "Quando" (PR #169): prazo e repetição na ficha, depois os lembretes, um de cada vez.

function patchTask(record: RecordDto, when: WhenDraft, priority: RecordPriority | null): Promise<RecordDto> {
  const body = sheetBody(record, { ...whenDue(when), repeat: when.repeat, priority });
  return api<RecordDto>(`/api/records/${record.id}`, { method: "PATCH", body: JSON.stringify(body) });
}

// Em série, não em paralelo: a API conta quantos a tarefa já tem para o limite de 5.
async function addReminders(recordId: string, bodies: readonly TaskReminderBody[]): Promise<void> {
  for (const body of bodies) await api<TaskReminderDto>(`/api/records/${recordId}/reminders`, { method: "POST", body: JSON.stringify(body) });
}

/**
 * Tarefa recém-criada ganha o Quando e a prioridade. Com lembretes escolhidos, a prioridade vem por último: assim
 * a alta não acrescenta o "1 h antes" automático por cima dos que a pessoa escolheu (priorityReminders na API).
 * Ex.: `await applyNewTaskWhen(record, rascunho, "high")`
 */
export async function applyNewTaskWhen(record: RecordDto, when: WhenDraft, priority: RecordPriority | null): Promise<RecordDto> {
  const hasWhen = when.day !== null || when.repeat !== null;
  const lastPriority = when.reminders.length > 0 ? priority : null;
  let current = record;
  if (hasWhen || (priority && !lastPriority)) current = await patchTask(current, when, lastPriority ? null : priority);
  await addReminders(record.id, when.reminders);
  return lastPriority ? patchTask(current, when, lastPriority) : current;
}

async function saveWhen(record: RecordDto, saved: readonly TaskReminderDto[], when: WhenDraft): Promise<void> {
  if (whenDueChanged(record, when)) await patchTask(record, when, record.priority);
  const changes = reminderChanges(saved, when);
  // Tira antes de pôr, para a troca de um lembrete por outro não esbarrar no limite.
  for (const id of changes.remove) await api(`/api/reminders/${id}`, { method: "DELETE" });
  await addReminders(record.id, changes.add);
}

/**
 * Pronto da folha do Quando na ficha: grava só o que mudou.
 * Ex.: `const save = useSaveWhen(record); save.mutate({ saved, when })`
 */
export function useSaveWhen(record: RecordDto) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ saved, when }: { saved: readonly TaskReminderDto[]; when: WhenDraft }) => saveWhen(record, saved, when),
    // As listas (Registros, Meu Dia, Agenda), o painel, os chamados e os lembretes desta tarefa, como refreshRecords.
    onSettled: () =>
      Promise.all(["records", "dashboard", "chamados", "reminders"].map((key) => client.invalidateQueries({ queryKey: [key] }))),
  });
}
