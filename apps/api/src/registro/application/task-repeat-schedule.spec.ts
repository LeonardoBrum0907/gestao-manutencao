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

// Sexta 04/12 à 0h01 de Brasília: o dia do prazo (quinta) acabou.
const fridayMidnight = new Date("2026-12-04T03:01:00.000Z");

function setup(source: RepeatSource = dailyAtEight, status: "open" | "in_progress" | "done" = "open") {
  const store = new FakeTaskRepeatStore();
  store.candidates.set("t1", { type: "task", status, hasNext: false, source });
  return { store, schedule: new TaskRepeatSchedule(store) };
}

describe("tarefa que se repete: o relógio da série", () => {
  it("durante o dia do prazo, mesmo depois do horário, nada muda", async () => {
    const { store, schedule } = setup();
    // Quinta 03/12 às 23h59 de Brasília.
    assert.equal(await schedule.advance(new Date("2026-12-04T02:59:00.000Z")), 0);
    assert.equal(store.rolled.length, 0);
  });

  // Regressão: a série só andava quando alguém concluía a tarefa (TaskRepeats.afterSave).
  it("à 0h a mesma tarefa vai para amanhã às 8h, sem criar outra, e o lembrete toca 15 min antes", async () => {
    const { store, schedule } = setup();
    assert.equal(await schedule.advance(fridayMidnight), 1);
    assert.equal(store.inserted.length, 0);
    const [{ id, due }] = store.rolled;
    assert.equal(id, "t1");
    assert.equal(due.to.toISOString(), "2026-12-04T11:00:00.000Z");
    const fireAt = reminderFireAt({ kind: "before", at: null, minutesBefore: 15 }, { dueAt: due.to, dueHasTime: true });
    assert.equal(fireAt?.toISOString(), "2026-12-04T10:45:00.000Z");
  });

  it("rola uma vez por dia: a segunda volta da mesma noite não mexe", async () => {
    const { store, schedule } = setup();
    await schedule.advance(fridayMidnight);
    assert.equal(await schedule.advance(new Date("2026-12-04T03:02:00.000Z")), 0);
    assert.equal(store.rolled.length, 1);
  });

  it("dias seguidos sem concluir: continua uma tarefa só, sempre com o prazo do dia", async () => {
    const { store, schedule } = setup();
    await schedule.advance(fridayMidnight);
    await schedule.advance(new Date("2026-12-05T03:01:00.000Z"));
    assert.equal(store.candidates.size, 1);
    assert.equal(store.candidates.get("t1")?.source?.dueAt?.toISOString(), "2026-12-05T11:00:00.000Z");
  });

  it("esquecida há dias (API parada) pula direto para hoje, nunca para um dia já vencido", async () => {
    const { store, schedule } = setup({ ...dailyAtEight, dueAt: new Date("2026-11-30T19:00:00.000Z") });
    // Quarta 02/12 às 10h de Brasília: vai para hoje às 16h, o horário da série.
    await schedule.advance(new Date("2026-12-02T13:00:00.000Z"));
    assert.equal(store.rolled[0].due.to.toISOString(), "2026-12-02T19:00:00.000Z");
  });

  it("série que passou da data final fica como está", async () => {
    const { store, schedule } = setup({ ...dailyAtEight, repeat: { every: "day", until: "2026-12-03" } });
    assert.equal(await schedule.advance(fridayMidnight), 0);
    assert.equal(store.rolled.length, 0);
  });

  it("concluída ou sem prazo fica de fora (a conclusão cuida dela)", async () => {
    for (const [source, status] of [[dailyAtEight, "done"], [{ ...dailyAtEight, dueAt: null }, "open"]] as const) {
      const { store, schedule } = setup(source, status);
      assert.equal(await schedule.advance(fridayMidnight), 0);
      assert.equal(store.rolled.length, 0);
    }
  });
});
