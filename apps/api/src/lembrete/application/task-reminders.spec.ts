import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DomainError } from "../../kernel/domain-error";
import { FakeReminderStore } from "./fake-reminder-store";
import { TaskReminders } from "./task-reminders";

function setup() {
  const store = new FakeReminderStore();
  store.tasks.set("t1", { type: "task" });
  store.tasks.set("p1", { type: "problem" });
  return { store, reminders: new TaskReminders(store) };
}

describe("lembretes da tarefa", () => {
  it("cria, lista e tira", async () => {
    const { reminders } = setup();
    const created = await reminders.add("t1", { kind: "before", minutesBefore: 60 });
    assert.deepEqual((await reminders.list("t1")).map((item) => item.minutesBefore), [60]);
    await reminders.remove(created.id);
    assert.deepEqual(await reminders.list("t1"), []);
  });

  it("recusa registro que não é tarefa e lembrete que não existe", async () => {
    const { reminders } = setup();
    await assert.rejects(reminders.add("p1", { kind: "before", minutesBefore: 60 }), (error: unknown) => error instanceof DomainError && error.statusCode === 400);
    await assert.rejects(reminders.remove("nada"), (error: unknown) => error instanceof DomainError && error.statusCode === 404);
  });

  it("adiar empurra o toque 1 h para frente", async () => {
    const { reminders, store } = setup();
    const created = await reminders.add("t1", { kind: "at", at: "2026-10-15T12:00:00.000Z" }, new Date("2026-10-15T09:00:00.000Z"));
    const result = await reminders.snooze(created.id, new Date("2026-10-15T12:00:30.000Z"));
    assert.equal(result.snoozedUntil, "2026-10-15T13:00:30.000Z");
    assert.equal(store.reminders[0].snoozedUntil, "2026-10-15T13:00:30.000Z");
  });

  // O caso do Léo: tarefa hoje às 15h, lembrete 2 h antes pedido às 14h.
  it("recusa o lembrete cuja hora de tocar já passou, com mensagem clara", async () => {
    const { reminders, store } = setup();
    store.tasks.set("t2", { type: "task", dueAt: new Date("2026-12-02T18:00:00.000Z"), dueHasTime: true });
    const twoPm = new Date("2026-12-02T17:00:00.000Z");
    await assert.rejects(reminders.add("t2", { kind: "before", minutesBefore: 120 }, twoPm), (error: unknown) => error instanceof DomainError && error.statusCode === 400 && /já passou/.test(error.message));
    await reminders.add("t2", { kind: "before", minutesBefore: 30 }, twoPm);
    assert.deepEqual(store.reminders.map((item) => item.minutesBefore), [30]);
  });

  it("na tarefa de todo dia às 8h, recusa 1 dia antes e aceita 15 min antes", async () => {
    const { reminders, store } = setup();
    store.tasks.set("t3", { type: "task", dueAt: new Date("2026-12-03T11:00:00.000Z"), dueHasTime: true, repeat: { every: "day" } });
    const now = new Date("2026-12-01T12:00:00.000Z");
    await assert.rejects(reminders.add("t3", { kind: "before", minutesBefore: 1440 }, now), (error: unknown) => error instanceof DomainError && /se repete/.test(error.message));
    await reminders.add("t3", { kind: "before", minutesBefore: 15 }, now);
    assert.deepEqual(store.reminders.map((item) => item.minutesBefore), [15]);
  });
  // Pedido do Léo: tarefa todo dia às 14:30, lembrete 15 min antes pedido às 17h. Hoje não toca; amanhã toca.
  it("na tarefa que se repete, aceita o lembrete que já passou hoje (pula para a próxima vez)", async () => {
    const { reminders, store } = setup();
    store.tasks.set("t4", { type: "task", dueAt: new Date("2026-12-02T17:30:00.000Z"), dueHasTime: true, repeat: { every: "day" } });
    const fivePm = new Date("2026-12-02T20:00:00.000Z");
    await reminders.add("t4", { kind: "before", minutesBefore: 15 }, fivePm);
    assert.deepEqual(store.reminders.map((item) => item.minutesBefore), [15]);
    store.tasks.set("t5", { type: "task", dueAt: new Date("2026-12-02T17:30:00.000Z"), dueHasTime: true, repeat: null });
    await assert.rejects(reminders.add("t5", { kind: "before", minutesBefore: 15 }, fivePm), (error: unknown) => error instanceof DomainError && /já passou/.test(error.message));
  });
});
