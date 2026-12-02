import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { reminderFireAt } from "@manutencao/shared";
import type { RepeatSource } from "../domain/task-repeat-next";
import { FakeTaskRepeatStore } from "./fake-task-repeat-store";
import { TaskRepeatSchedule } from "./task-repeat-schedule";

// Tarefa para quinta 03/12/2026 às 8h de Brasília (11h UTC), todo dia, lembrete 15 min antes.
const dailyAtEight: RepeatSource = {
  body: "Ronda das correntes",
  memberId: null,
  memberIds: [],
  factoryId: null,
  tag: null,
  line: null,
  priority: null,
  notes: null,
  dueAt: new Date("2026-12-03T11:00:00.000Z"),
  dueHasTime: true,
  repeat: { every: "day" },
  reminders: [{ kind: "before", at: null, minutesBefore: 15 }],
};

function setup(source: RepeatSource = dailyAtEight, status: "open" | "in_progress" | "done" = "open") {
  const store = new FakeTaskRepeatStore();
  store.candidates.set("t1", { type: "task", status, hasNext: false, source });
  return { store, schedule: new TaskRepeatSchedule(store) };
}

describe("tarefa que se repete: o relógio da série", () => {
  it("antes do dia do prazo, nada nasce", async () => {
    const { store, schedule } = setup();
    // Quarta 02/12 às 23h de Brasília.
    assert.equal(await schedule.advance(new Date("2026-12-03T02:00:00.000Z")), 0);
    assert.equal(store.inserted.length, 0);
  });

  // Regressão: a série só andava quando alguém concluía a tarefa (TaskRepeats.afterSave).
  it("no dia do prazo nasce a de amanhã às 8h, mesmo sem concluir a de hoje, com o lembrete 15 min antes", async () => {
    const { store, schedule } = setup();
    // Quinta 03/12 à 0h01 de Brasília.
    assert.equal(await schedule.advance(new Date("2026-12-03T03:01:00.000Z")), 1);
    const { next } = store.inserted[0];
    assert.equal(next.state.dueAt?.toISOString(), "2026-12-04T11:00:00.000Z");
    assert.equal(next.state.status, "open");
    assert.deepEqual(next.reminders, [{ kind: "before", minutesBefore: 15 }]);
    const fireAt = reminderFireAt({ kind: "before", at: null, minutesBefore: 15 }, { dueAt: next.state.dueAt, dueHasTime: true });
    assert.equal(fireAt?.toISOString(), "2026-12-04T10:45:00.000Z");
  });

  it("a série que já tem a próxima não ganha outra", async () => {
    const { store, schedule } = setup();
    await schedule.advance(new Date("2026-12-03T03:01:00.000Z"));
    assert.equal(await schedule.advance(new Date("2026-12-03T03:02:00.000Z")), 0);
    assert.equal(store.inserted.length, 1);
  });

  it("tarefa esquecida há dias ganha a de hoje, nunca uma já vencida", async () => {
    const { store, schedule } = setup({ ...dailyAtEight, dueAt: new Date("2026-11-30T19:00:00.000Z") });
    // Quarta 02/12 às 10h de Brasília: a próxima é hoje às 16h, o horário da série.
    await schedule.advance(new Date("2026-12-02T13:00:00.000Z"));
    assert.equal(store.inserted[0].next.state.dueAt?.toISOString(), "2026-12-02T19:00:00.000Z");
  });

  it("série que passou da data final não ganha a próxima", async () => {
    const { store, schedule } = setup({ ...dailyAtEight, repeat: { every: "day", until: "2026-12-03" } });
    assert.equal(await schedule.advance(new Date("2026-12-03T03:01:00.000Z")), 0);
    assert.equal(store.inserted.length, 0);
  });

  it("concluída, sem prazo ou sem regra fica de fora (a conclusão cuida dela)", async () => {
    for (const [source, status] of [[dailyAtEight, "done"], [{ ...dailyAtEight, dueAt: null }, "open"]] as const) {
      const { store, schedule } = setup(source, status);
      assert.equal(await schedule.advance(new Date("2026-12-03T03:01:00.000Z")), 0);
      assert.equal(store.inserted.length, 0);
    }
  });
});
