import { reminderFireAt, type ReminderDue, type ReminderRule } from "./reminder";
import { repeatDayAfter, type TaskRepeat } from "./task-repeat";
import { GESTOR_TIME_ZONE } from "./time-zone";

// Se o lembrete novo cabe na tarefa: não pode tocar num horário que já passou (na tarefa que se repete, só se também
// já tiver passado na próxima vez) e, na tarefa que se repete, não pode tocar antes de a vez anterior acabar. A API
// recusa com a mensagem; a tela deixa o atalho cinza.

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

type NextFire = { fireAt: Date; rollAt: Date };

// Na vez seguinte da série (mesmo horário, lembrete fixo andando os mesmos dias): quando o lembrete tocaria e a 0h
// que fecha o dia do prazo atual, quando a tarefa rola para essa vez. Nulo sem repetição, sem prazo ou no fim da série.
function nextOccurrenceFire(rule: ReminderRule, task: ReminderTask): NextFire | null {
  if (!task.repeat || task.dueAt === null) return null;
  const due = new Date(task.dueAt);
  const dueDay = dayFormat.format(due);
  const nextDay = repeatDayAfter(task.repeat, dueDay);
  if (!nextDay) return null;
  const shiftMs = daysBetween(dueDay, nextDay) * DAY_MS;
  const nextRule = rule.kind === "at" && rule.at ? { ...rule, at: new Date(new Date(rule.at).getTime() + shiftMs).toISOString() } : rule;
  const fireAt = reminderFireAt(nextRule, { dueAt: new Date(due.getTime() + shiftMs), dueHasTime: task.dueHasTime });
  return fireAt ? { fireAt, rollAt: startOfDayAfter(dueDay) } : null;
}

function isPast(fireAt: Date, now: Date): boolean {
  return fireAt.getTime() < now.getTime() - REMINDER_PAST_SLACK_MS;
}

/**
 * Por que o lembrete não serve nesta tarefa, ou nulo. "Antes do prazo" sem prazo ainda serve: toca quando houver prazo.
 * Na tarefa que se repete, o que já passou nesta vez serve se tocar na próxima: pula hoje (o relógio não toca hora
 * anterior à criação, dueFireAt na API) e começa quando a tarefa rolar (pedido do Léo, PR #169).
 * @example reminderMisfit({ kind: "before", at: null, minutesBefore: 120 }, { dueAt: hojeAs15h, dueHasTime: true, repeat: null }, hojeAs14h) // "past"
 */
export function reminderMisfit(rule: ReminderRule, task: ReminderTask, now: Date): ReminderMisfit | null {
  const fireAt = reminderFireAt(rule, task);
  const next = nextOccurrenceFire(rule, task);
  // Tocaria antes de a vez atual acabar: depois que ela rola, nunca mais toca.
  if (next && next.fireAt < next.rollAt) return "before_previous";
  if (!fireAt || !isPast(fireAt, now)) return null;
  return next && !isPast(next.fireAt, now) ? null : "past";
}

/**
 * Primeira vez que o lembrete toca de verdade: nesta vez da tarefa ou, se aqui já passou e ela se repete, na próxima.
 * Nulo quando depende do prazo e a tarefa não tem prazo.
 * @example reminderFirstFire(before(15), todoDiaHojeAs1430, hojeAs17h) // amanhã 14:15
 */
export function reminderFirstFire(rule: ReminderRule, task: ReminderTask, now: Date): Date | null {
  const fireAt = reminderFireAt(rule, task);
  if (!fireAt || !isPast(fireAt, now)) return fireAt;
  return nextOccurrenceFire(rule, task)?.fireAt ?? fireAt;
}

/**
 * Se o lembrete pula a vez atual (já passou aqui) e só começa na próxima vez da tarefa que se repete.
 * @example reminderSkipsCurrent(before(15), todoDiaHojeAs1430, hojeAs17h) // true
 */
export function reminderSkipsCurrent(rule: ReminderRule, task: ReminderTask, now: Date): boolean {
  const fireAt = reminderFireAt(rule, task);
  return fireAt !== null && isPast(fireAt, now) && reminderMisfit(rule, task, now) === null;
}
