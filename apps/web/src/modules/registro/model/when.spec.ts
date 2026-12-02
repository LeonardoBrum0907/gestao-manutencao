import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { TaskReminderDto } from "@manutencao/shared";
import { emptyWhen, reminderChanges, toggleReminder, whenDue, whenDueChanged, whenOfRecord, whenSummary, withRepeat, MAX_WHEN_REMINDERS } from "./when";

const today = "2026-12-02";
const fifteen = { kind: "before" as const, minutesBefore: 15 };
const thirty = { kind: "before" as const, minutesBefore: 30 };
const saved = (id: string, minutesBefore: number): TaskReminderDto => ({ id, recordId: "t1", kind: "before", at: null, minutesBefore, snoozedUntil: null, createdAt: "2026-12-01T10:00:00.000Z" });
// Todo dia às 14:30 de Brasília (17:30 UTC).
const daily = { dueAt: "2026-12-02T17:30:00.000Z", dueHasTime: true, repeat: { every: "day" as const } };

describe("bloco Quando", () => {
  it("resume prazo, repetição e lembrete numa frase descritiva", () => {
    const noon = new Date("2026-12-02T15:00:00.000Z");
    const draft = { day: today, clock: "14:30", repeat: { every: "day" as const }, reminders: [fifteen] };
    assert.equal(whenSummary(draft, today, noon), "Hoje às 14:30 · Repete todo dia · Lembrete 15 min antes");
    assert.equal(whenSummary(emptyWhen(null), today, noon), "Sem data");
    assert.equal(whenSummary({ ...emptyWhen("2026-12-03"), reminders: [fifteen, thirty] }, today, noon), "Amanhã · 2 lembretes");
    assert.equal(whenSummary({ ...emptyWhen(today), clock: "14:30" }, today, noon), "Hoje às 14:30");
  });

  it("diz a repetição por extenso", () => {
    const noon = new Date("2026-12-02T15:00:00.000Z");
    const monday = { every: "week" as const, interval: 1, weekdays: [1], since: "2026-12-07" };
    assert.equal(whenSummary({ ...emptyWhen("2026-12-07"), repeat: monday }, today, noon), "07 dez · Repete toda segunda");
    assert.equal(whenSummary({ ...emptyWhen("2026-12-05"), repeat: { every: "month", dayOfMonth: 5 } }, today, noon), "05 dez · Repete todo dia 5 do mês");
    assert.equal(whenSummary({ ...emptyWhen(today), repeat: { every: "workday" } }, today, noon), "Hoje · Repete em dias úteis (seg a sex)");
  });

  it("depois que o prazo de hoje passou, mostra a próxima vez", () => {
    const fivePm = new Date("2026-12-02T20:00:00.000Z");
    const draft = { day: today, clock: "14:30", repeat: { every: "day" as const }, reminders: [] };
    assert.equal(whenSummary(draft, today, fivePm), "Hoje às 14:30 · Repete todo dia · Próxima: amanhã às 14:30");
    assert.equal(whenSummary({ ...draft, repeat: null }, today, fivePm), "Hoje às 14:30");
  });

  it("prazo só com dia vai ao meio-dia; com horário, na hora", () => {
    assert.deepEqual(whenDue(emptyWhen(today)), { dueAt: "2026-12-02T15:00:00.000Z", dueHasTime: false });
    assert.deepEqual(whenDue({ ...emptyWhen(today), clock: "14:30" }), { dueAt: "2026-12-02T17:30:00.000Z", dueHasTime: true });
    assert.deepEqual(whenDue(emptyWhen(null)), { dueAt: null, dueHasTime: false });
  });

  it("lê a tarefa gravada com os lembretes dela", () => {
    const draft = whenOfRecord(daily, [saved("r1", 15)]);
    assert.deepEqual(draft, { day: today, clock: "14:30", repeat: { every: "day" }, reminders: [fifteen] });
    assert.equal(whenDueChanged(daily, draft), false);
    assert.equal(whenDueChanged(daily, { ...draft, clock: "15:00" }), true);
  });

  it("repetir sem dia põe a tarefa no primeiro dia da regra", () => {
    // 31/10/2026 é sábado: dias úteis começa na segunda.
    assert.equal(withRepeat(emptyWhen(null), { every: "workday" }, "2026-10-31").day, "2026-11-02");
    assert.equal(withRepeat(emptyWhen(today), { every: "day" }, today).day, today);
  });

  it("lembrete liga e desliga, até o limite", () => {
    const on = toggleReminder(emptyWhen(today), fifteen);
    assert.deepEqual(on.reminders, [fifteen]);
    assert.deepEqual(toggleReminder(on, fifteen).reminders, []);
    let full = { ...emptyWhen(today), clock: "14:30" };
    for (const minutes of [0, 5, 10, 15, 30]) full = toggleReminder(full, { kind: "before", minutesBefore: minutes });
    assert.equal(toggleReminder(full, { kind: "before", minutesBefore: 60 }).reminders.length, MAX_WHEN_REMINDERS);
  });

  it("no Pronto, cria o que entrou e tira o que saiu", () => {
    const draft = { ...whenOfRecord(daily, []), reminders: [thirty] };
    assert.deepEqual(reminderChanges([saved("r1", 15)], draft), { add: [thirty], remove: ["r1"] });
    assert.deepEqual(reminderChanges([saved("r1", 15)], { ...draft, reminders: [fifteen] }), { add: [], remove: [] });
  });
});
