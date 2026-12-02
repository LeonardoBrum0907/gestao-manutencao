import { beforeLabel, repeatDayAfter, taskRepeatLabel, type ReminderRule, type ReminderTask, type TaskReminderBody, type TaskReminderDto, type TaskRepeat } from "@manutencao/shared";
import { dayLabel, dueDay } from "./board";
import { dueAtWithClock, dueClockOf, type DueValue } from "./due-time";
import { sameReminderRule } from "./reminder-presets";
import { fireShortText } from "./reminders";
import { repeatPatch } from "./task-repeat";

// Bloco "Quando" da tarefa (opção 1 do PR #169): dia, horário, repetição e lembretes escolhidos juntos numa folha
// que sobe de baixo, gravados de uma vez no Pronto. Serve ao cartão de adicionar e à ficha.

/** O que a folha do Quando edita antes do Pronto. `clock` vazio: só o dia. */
export type WhenDraft = { day: string | null; clock: string; repeat: TaskRepeat | null; reminders: TaskReminderBody[] };

/** Até quantos lembretes a folha deixa escolher (o mesmo limite da API, MAX_REMINDERS_PER_TASK). */
export const MAX_WHEN_REMINDERS = 5;

/**
 * Quando vazio, já no dia da lista onde a tarefa nasce (ou sem dia).
 * @example emptyWhen("2026-12-02") // { day: "2026-12-02", clock: "", repeat: null, reminders: [] }
 */
export function emptyWhen(day: string | null): WhenDraft {
  return { day, clock: "", repeat: null, reminders: [] };
}

function bodyOfSaved(reminder: TaskReminderDto): TaskReminderBody {
  if (reminder.kind === "at") return { kind: "at", at: reminder.at ?? "" };
  return { kind: "before", minutesBefore: reminder.minutesBefore ?? 0 };
}

/**
 * O Quando de uma tarefa gravada, com os lembretes que ela já tem.
 * @example whenOfRecord({ dueAt: "2026-12-02T17:30:00.000Z", dueHasTime: true, repeat: null }, []) // dia 02/12, "14:30"
 */
export function whenOfRecord(record: ReminderTask, saved: readonly TaskReminderDto[]): WhenDraft {
  const dueAt = record.dueAt === null ? null : new Date(record.dueAt).toISOString();
  return {
    day: dueAt ? dueDay(dueAt) : null,
    clock: dueAt && record.dueHasTime ? dueClockOf(dueAt) : "",
    repeat: record.repeat,
    reminders: saved.map(bodyOfSaved),
  };
}

/**
 * O prazo que o Quando grava. Sem horário, o dia vai para o meio-dia, como o resto da tela (dueAtOf).
 * @example whenDue({ day: "2026-12-02", clock: "14:30", … }) // { dueAt: "2026-12-02T17:30:00.000Z", dueHasTime: true }
 */
export function whenDue(draft: WhenDraft): DueValue {
  if (!draft.day) return { dueAt: null, dueHasTime: false };
  return { dueAt: dueAtWithClock(draft.day, draft.clock || "12:00"), dueHasTime: draft.clock !== "" };
}

/** A tarefa como o lembrete vê: prazo e repetição do rascunho. */
export function whenTask(draft: WhenDraft): ReminderTask {
  return { ...whenDue(draft), repeat: draft.repeat };
}

/**
 * Escolher a repetição. Sem dia, a tarefa ganha o primeiro dia da regra a partir de hoje (como a ficha, repeatPatch).
 * @example withRepeat(emptyWhen(null), { every: "workday" }, "2026-10-31") // dia 02/11 (segunda)
 */
export function withRepeat(draft: WhenDraft, repeat: TaskRepeat | null, today: string): WhenDraft {
  const patch = repeatPatch(whenDue(draft), repeat, today);
  const day = patch.dueAt ? dueDay(patch.dueAt) : draft.day;
  return { ...draft, repeat, day };
}

/**
 * Liga ou desliga um lembrete: o igual que já está sai; o novo entra até o limite.
 * @example toggleReminder(emptyWhen("2026-12-02"), { kind: "before", minutesBefore: 15 }).reminders // [{ kind: "before", minutesBefore: 15 }]
 */
export function toggleReminder(draft: WhenDraft, body: TaskReminderBody): WhenDraft {
  const due = whenDue(draft);
  const matches = (item: TaskReminderBody) => sameReminderRule(ruleOf(item), body, due);
  if (draft.reminders.some(matches)) return { ...draft, reminders: draft.reminders.filter((item) => !matches(item)) };
  if (draft.reminders.length >= MAX_WHEN_REMINDERS) return draft;
  return { ...draft, reminders: [...draft.reminders, body] };
}

/** O lembrete do rascunho no formato que as contas do shared usam. */
export function ruleOf(body: TaskReminderBody): ReminderRule {
  return body.kind === "at" ? { kind: body.kind, at: body.at, minutesBefore: null } : { kind: body.kind, at: null, minutesBefore: body.minutesBefore };
}

/** O rascunho como a lista de "gravados" que os atalhos de lembrete marcam (reminderPresets). */
export function draftAsSaved(draft: WhenDraft): TaskReminderDto[] {
  return draft.reminders.map((body, index) => ({ id: `rascunho-${index}`, recordId: "", ...ruleOf(body), snoozedUntil: null, createdAt: "" }));
}

function dayText(day: string, clock: string, today: string): string {
  const label = dayLabel(day, today);
  return clock ? `${label} às ${clock}` : label;
}

// "Repete todo dia", "Repete toda segunda", "Repete em dias úteis (seg a sex)": diz o que é, não só a regra.
function repeatText(repeat: TaskRepeat): string {
  if (repeat.every === "workday") return "Repete em dias úteis (seg a sex)";
  const label = taskRepeatLabel(repeat);
  return `Repete ${label.charAt(0).toLowerCase()}${label.slice(1)}`;
}

// Depois que o prazo desta vez passou (a tarefa só rola à 0h), diz quando é a próxima.
function nextText(draft: WhenDraft, today: string, now: Date): string | null {
  if (!draft.repeat || !draft.day) return null;
  const due = whenDue(draft).dueAt;
  const passed = draft.clock ? due !== null && new Date(due) < now : draft.day < today;
  const next = passed ? repeatDayAfter(draft.repeat, draft.day) : null;
  return next ? `Próxima: ${dayText(next, draft.clock, today).toLowerCase()}` : null;
}

function reminderSummary(draft: WhenDraft, today: string): string | null {
  if (draft.reminders.length === 0) return null;
  if (draft.reminders.length > 1) return `${draft.reminders.length} lembretes`;
  const [only] = draft.reminders;
  if (only.kind === "at") return `Lembrete ${fireShortText(new Date(only.at), today).toLowerCase()}`;
  const rule = beforeLabel(only.minutesBefore, draft.day === null || draft.clock !== "");
  return `Lembrete ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`;
}

/**
 * A linha do Quando, descritiva (pedido do Léo no PR #169): prazo, repetição, próxima vez se a de hoje já passou e
 * lembrete; ou "Sem data".
 * @example whenSummary({ day: "2026-12-02", clock: "14:30", repeat: { every: "day" }, reminders: [quinzeAntes] }, "2026-12-02", meioDia) // "Hoje às 14:30 · Repete todo dia · Lembrete 15 min antes"
 */
export function whenSummary(draft: WhenDraft, today: string, now: Date = new Date()): string {
  const parts = [
    draft.day ? dayText(draft.day, draft.clock, today) : "Sem data",
    draft.repeat ? repeatText(draft.repeat) : null,
    nextText(draft, today, now),
    reminderSummary(draft, today),
  ];
  return parts.filter((part): part is string => part !== null).join(" · ");
}

/** O que muda nos lembretes gravados ao dar Pronto na ficha. */
export type ReminderChanges = { add: TaskReminderBody[]; remove: string[] };

/**
 * Lembretes a criar e a tirar para a tarefa ficar como o rascunho.
 * @example reminderChanges([quinzeAntesGravado], { …, reminders: [trintaAntes] }) // { add: [trintaAntes], remove: ["r1"] }
 */
export function reminderChanges(saved: readonly TaskReminderDto[], draft: WhenDraft): ReminderChanges {
  const due = whenDue(draft);
  const kept = (reminder: TaskReminderDto) => draft.reminders.some((body) => sameReminderRule(reminder, body, due));
  const isNew = (body: TaskReminderBody) => !saved.some((reminder) => sameReminderRule(reminder, body, due));
  return { add: draft.reminders.filter(isNew), remove: saved.filter((reminder) => !kept(reminder)).map((reminder) => reminder.id) };
}

/**
 * Se o prazo ou a repetição mudaram em relação ao gravado (para não regravar a ficha à toa).
 * @example whenDueChanged(tarefa, whenOfRecord(tarefa, [])) // false
 */
export function whenDueChanged(record: ReminderTask, draft: WhenDraft): boolean {
  const before = whenOfRecord(record, []);
  return before.day !== draft.day || before.clock !== draft.clock || JSON.stringify(before.repeat) !== JSON.stringify(draft.repeat);
}
