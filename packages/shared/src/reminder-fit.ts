import { reminderFireAt, type ReminderDue, type ReminderRule } from "./reminder";
import { repeatDayAfter, type TaskRepeat } from "./task-repeat";
import { GESTOR_TIME_ZONE } from "./time-zone";

// Se o lembrete novo cabe na tarefa: não pode tocar num horário que já passou e, na tarefa que se repete, não pode
// tocar antes de a vez anterior acabar. A API recusa com a mensagem; a tela deixa o atalho cinza.

/** A tarefa vista pelo lembrete novo: prazo e repetição. */
export type ReminderTask = ReminderDue & { repeat: TaskRepeat | null };

export type ReminderMisfit = "past" | "before_previous";

// Folga para quem cria "1 h antes" com o prazo daqui a 1 h exata: o minuto da gravação não conta como passado.
export const REMINDER_PAST_SLACK_MS = 60 * 1000;

export const REMINDER_MISFIT_TEXT: Record<ReminderMisfit, string> = {
  past: "Esse lembrete tocaria num horário que já passou. Escolha menos antecedência ou um horário mais tarde.",
  before_previous: "Nesta tarefa que se repete, o lembrete tocaria antes de acabar o dia da vez anterior e não tocaria nas próximas. Escolha menos antecedência.",
};

const DAY_MS = 24 * 60 * 60 * 1000;
// Brasília não tem horário de verão desde 2019: o fuso fixo -03:00 acha a 0h certa (como em reminder.ts).
const GESTOR_OFFSET = "-03:00";
const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: GESTOR_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / DAY_MS);
}

function startOfDayAfter(day: string): Date {
  return new Date(Date.parse(`${day}T00:00:00${GESTOR_OFFSET}`) + DAY_MS);
}

// Na vez seguinte da série (mesmo horário, lembrete fixo andando os mesmos dias), o lembrete tocaria antes da 0h
// que fecha o dia do prazo atual? Até essa 0h a vez atual segue aberta, então esse toque nunca acontece.
function firesBeforeRoll(rule: ReminderRule, task: ReminderTask): boolean {
  if (!task.repeat || task.dueAt === null) return false;
  const due = new Date(task.dueAt);
  const dueDay = dayFormat.format(due);
  const nextDay = repeatDayAfter(task.repeat, dueDay);
  if (!nextDay) return false;
  const shiftMs = daysBetween(dueDay, nextDay) * DAY_MS;
  const nextRule = rule.kind === "at" && rule.at ? { ...rule, at: new Date(new Date(rule.at).getTime() + shiftMs).toISOString() } : rule;
  const fireAt = reminderFireAt(nextRule, { dueAt: new Date(due.getTime() + shiftMs), dueHasTime: task.dueHasTime });
  return fireAt !== null && fireAt < startOfDayAfter(dueDay);
}

/**
 * Por que o lembrete não serve nesta tarefa, ou nulo. "Antes do prazo" sem prazo ainda serve: toca quando houver prazo.
 * @example reminderMisfit({ kind: "before", at: null, minutesBefore: 120 }, { dueAt: hojeAs15h, dueHasTime: true, repeat: null }, hojeAs14h) // "past"
 */
export function reminderMisfit(rule: ReminderRule, task: ReminderTask, now: Date): ReminderMisfit | null {
  const fireAt = reminderFireAt(rule, task);
  if (fireAt && fireAt.getTime() < now.getTime() - REMINDER_PAST_SLACK_MS) return "past";
  return firesBeforeRoll(rule, task) ? "before_previous" : null;
}
