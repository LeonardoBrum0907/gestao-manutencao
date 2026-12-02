import { nextRepeatDay, scheduledRepeatDay, type RecordPriority, type ReminderRule, type TaskReminderBody, type TaskRepeat } from "@manutencao/shared";
import { dueAtOnDay } from "./agenda-day";
import { calendarDay, nextCalendarDay, startOfDay } from "./follow-up";
import type { RecordState } from "./record-state";

/** A tarefa concluída que tem regra de repetição: o que passa para a próxima. */
export type RepeatSource = {
  body: string;
  memberId: string | null;
  memberIds: string[];
  factoryId: string | null;
  tag: string | null;
  line: string | null;
  priority: RecordPriority | null;
  notes: string | null;
  dueAt: Date | null;
  dueHasTime: boolean;
  repeat: TaskRepeat;
  reminders: ReminderRule[];
};

export type NextTask = { state: RecordState; reminders: TaskReminderBody[] };

/**
 * A próxima tarefa da série: mesmo texto, local, responsável, prioridade e lembretes, aberta, com o prazo no
 * dia seguinte da regra e o mesmo horário. Anexos e o que foi feito ficam só na concluída.
 * Nula quando a série terminou (a próxima data passa do "até" da regra).
 * @example nextTask(tarefaDeSegunda, new Date("2026-11-02T18:00:00Z"))?.state.dueAt // segunda 09/11
 */
export function nextTask(source: RepeatSource, now: Date): NextTask | null {
  const day = nextRepeatDay(source.repeat, source.dueAt ? calendarDay(source.dueAt) : null, calendarDay(now));
  return day ? taskOnDay(source, day, now) : null;
}

/**
 * A próxima que nasce pelo relógio da série, sem esperar a conclusão: no primeiro dia da regra depois do prazo,
 * nunca antes de hoje, no mesmo horário e com os mesmos lembretes. Nula sem prazo ou quando a série terminou.
 * @example scheduledTask(tarefaDeHojeAs8, quintaMeiaNoite)?.state.dueAt // sexta às 8h
 */
export function scheduledTask(source: RepeatSource, now: Date): NextTask | null {
  if (!source.dueAt) return null;
  const day = scheduledRepeatDay(source.repeat, calendarDay(source.dueAt), calendarDay(now));
  return day ? taskOnDay(source, day, now) : null;
}

/**
 * Até quando o prazo da última tarefa da série precisa estar para ela ganhar a próxima: o fim de hoje no fuso
 * do gestor. A próxima nasce quando chega o dia do prazo, cedo o bastante para o lembrete de até 1 dia antes tocar.
 * @example seriesDueCutoff(new Date("2026-12-03T03:01:00Z")) // 2026-12-04T03:00:00Z (0h de sexta em Brasília)
 */
export function seriesDueCutoff(now: Date): Date {
  return startOfDay(nextCalendarDay(calendarDay(now)));
}

/**
 * Reabrir a concluída apaga a próxima só se o relógio da série ainda não a teria criado (o dia do prazo não chegou).
 * @example keepsNextOnReopen(new Date("2026-12-03T11:00:00Z"), new Date("2026-12-03T15:00:00Z")) // true
 */
export function keepsNextOnReopen(dueAt: Date | null, now: Date): boolean {
  return dueAt !== null && dueAt < seriesDueCutoff(now);
}

// A tarefa da série no dia dado, no mesmo horário, com os lembretes acompanhando o prazo.
function taskOnDay(source: RepeatSource, day: string, now: Date): NextTask {
  const dueAt = dueAtOnDay(day, source.dueAt);
  return { state: nextState(source, dueAt, now), reminders: shiftReminders(source.reminders, source.dueAt, dueAt) };
}

function nextState(source: RepeatSource, dueAt: Date, now: Date): RecordState {
  return {
    type: "task",
    body: source.body,
    occurredAt: now,
    status: "open",
    memberId: source.memberId,
    factoryId: source.factoryId,
    lineId: null,
    lineLabel: null,
    tag: source.tag,
    line: source.line,
    priority: source.priority,
    tone: null,
    dueAt,
    dueHasTime: source.dueAt !== null && source.dueHasTime,
    notes: source.notes,
    origin: "inbox",
    dayNumber: null,
    openedAt: null,
    closedAt: null,
    durationMin: null,
    memberIds: source.memberIds,
    machineId: null,
    subassemblyId: null,
  };
}

// "Antes do prazo" acompanha o prazo novo sozinho; data e hora fixa anda os mesmos dias que o prazo andou.
// Fixa numa tarefa que não tinha prazo não tem como andar junto e fica só na concluída.
function shiftReminders(rules: ReminderRule[], oldDue: Date | null, newDue: Date): TaskReminderBody[] {
  const shift = oldDue ? newDue.getTime() - oldDue.getTime() : null;
  return rules.flatMap((rule): TaskReminderBody[] => {
    if (rule.kind === "before" && rule.minutesBefore !== null) return [{ kind: "before", minutesBefore: rule.minutesBefore }];
    if (rule.kind === "at" && rule.at && shift !== null) return [{ kind: "at", at: new Date(new Date(rule.at).getTime() + shift).toISOString() }];
    return [];
  });
}
