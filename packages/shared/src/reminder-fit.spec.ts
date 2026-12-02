import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { reminderFirstFire, reminderMisfit, reminderSkipsCurrent, type ReminderTask } from "./reminder-fit";

const before = (minutesBefore: number) => ({ kind: "before" as const, at: null, minutesBefore });
// Hoje, quarta 02/12/2026, às 15h de Brasília (18h UTC).
const todayAtThree: ReminderTask = { dueAt: "2026-12-02T18:00:00.000Z", dueHasTime: true, repeat: null };
// Quinta 03/12 às 8h de Brasília (11h UTC), todo dia.
const dailyAtEight: ReminderTask = { dueAt: "2026-12-03T11:00:00.000Z", dueHasTime: true, repeat: { every: "day" } };

describe("lembrete novo: cabe na tarefa?", () => {
  // O caso do Léo: tarefa hoje às 15h, lembrete 2 h antes criado às 14h.
  it("recusa o lembrete cuja hora de tocar já passou", () => {
    assert.equal(reminderMisfit(before(120), todayAtThree, new Date("2026-12-02T17:00:00.000Z")), "past");
    assert.equal(reminderMisfit({ kind: "at", at: "2026-12-02T16:00:00.000Z", minutesBefore: null }, todayAtThree, new Date("2026-12-02T17:00:00.000Z")), "past");
  });

  it("aceita o que ainda vai tocar, e 1 h antes com o prazo daqui a 1 h exata", () => {
    assert.equal(reminderMisfit(before(30), todayAtThree, new Date("2026-12-02T17:00:00.000Z")), null);
    assert.equal(reminderMisfit(before(60), todayAtThree, new Date("2026-12-02T17:00:30.000Z")), null);
  });

  it("antes do prazo sem prazo ainda serve: toca quando houver prazo", () => {
    assert.equal(reminderMisfit(before(120), { dueAt: null, dueHasTime: false, repeat: null }, new Date("2026-12-02T17:00:00.000Z")), null);
  });

  it("prazo só com dia: na véspera às 7h já passou se hoje é a véspera depois das 7h", () => {
    const dayOnly: ReminderTask = { dueAt: "2026-12-03T15:00:00.000Z", dueHasTime: false, repeat: null };
    assert.equal(reminderMisfit(before(1440), dayOnly, new Date("2026-12-02T17:00:00.000Z")), "past");
    assert.equal(reminderMisfit(before(0), dayOnly, new Date("2026-12-02T17:00:00.000Z")), null);
  });
});

describe("lembrete novo em tarefa que se repete", () => {
  // Terça 01/12 às 9h de Brasília: nada aqui já passou.
  const now = new Date("2026-12-01T12:00:00.000Z");

  it("todo dia às 8h: 15 min ou 2 h antes tocam em toda vez", () => {
    assert.equal(reminderMisfit(before(15), dailyAtEight, now), null);
    assert.equal(reminderMisfit(before(120), dailyAtEight, now), null);
  });

  // Tocaria às 8h da véspera, quando a vez anterior ainda está aberta: depois que ela rola, nunca mais toca.
  it("todo dia às 8h: 1 dia antes cai na vez anterior", () => {
    assert.equal(reminderMisfit(before(1440), dailyAtEight, now), "before_previous");
  });

  it("toda semana: 1 dia antes cabe", () => {
    const weekly: ReminderTask = { ...dailyAtEight, repeat: { every: "week", interval: 1, weekdays: [4], since: "2026-12-03" } };
    assert.equal(reminderMisfit(before(1440), weekly, now), null);
  });

  it("hora fixa na noite anterior cai na vez anterior a partir da segunda vez", () => {
    assert.equal(reminderMisfit({ kind: "at", at: "2026-12-02T23:00:00.000Z", minutesBefore: null }, dailyAtEight, now), "before_previous");
    assert.equal(reminderMisfit({ kind: "at", at: "2026-12-03T10:30:00.000Z", minutesBefore: null }, dailyAtEight, now), null);
  });

  it("série que acaba no próximo prazo não tem vez seguinte para conferir", () => {
    assert.equal(reminderMisfit(before(1440), { ...dailyAtEight, repeat: { every: "day", until: "2026-12-03" } }, now), null);
  });
});

describe("lembrete em tarefa que se repete e cuja hora de hoje já passou", () => {
  // O pedido do Léo: tarefa todo dia às 14:30, hoje quarta 02/12; são 17h de Brasília (20h UTC).
  const dailyAtTwoThirty: ReminderTask = { dueAt: "2026-12-02T17:30:00.000Z", dueHasTime: true, repeat: { every: "day" } };
  const fivePm = new Date("2026-12-02T20:00:00.000Z");

  it("aceita 15 e 30 min antes: hoje não toca, amanhã toca", () => {
    assert.equal(reminderMisfit(before(15), dailyAtTwoThirty, fivePm), null);
    assert.equal(reminderMisfit(before(30), dailyAtTwoThirty, fivePm), null);
  });

  it("o primeiro toque fica para amanhã no mesmo horário", () => {
    assert.equal(reminderFirstFire(before(15), dailyAtTwoThirty, fivePm)?.toISOString(), "2026-12-03T17:15:00.000Z");
    assert.equal(reminderSkipsCurrent(before(15), dailyAtTwoThirty, fivePm), true);
  });

  it("o que ainda vai tocar hoje não pula", () => {
    const noon = new Date("2026-12-02T15:00:00.000Z");
    assert.equal(reminderFirstFire(before(15), dailyAtTwoThirty, noon)?.toISOString(), "2026-12-02T17:15:00.000Z");
    assert.equal(reminderSkipsCurrent(before(15), dailyAtTwoThirty, noon), false);
  });

  it("hora fixa de hoje que já passou anda para amanhã", () => {
    const at = { kind: "at" as const, at: "2026-12-02T17:00:00.000Z", minutesBefore: null };
    assert.equal(reminderMisfit(at, dailyAtTwoThirty, fivePm), null);
    assert.equal(reminderFirstFire(at, dailyAtTwoThirty, fivePm)?.toISOString(), "2026-12-03T17:00:00.000Z");
  });

  it("1 dia antes continua caindo na vez anterior", () => {
    assert.equal(reminderMisfit(before(1440), dailyAtTwoThirty, fivePm), "before_previous");
  });

  it("sem repetição, o que já passou continua recusado", () => {
    assert.equal(reminderMisfit(before(15), { ...dailyAtTwoThirty, repeat: null }, fivePm), "past");
    assert.equal(reminderSkipsCurrent(before(15), { ...dailyAtTwoThirty, repeat: null }, fivePm), false);
  });

  it("série que acaba hoje não tem próxima vez: recusa", () => {
    assert.equal(reminderMisfit(before(15), { ...dailyAtTwoThirty, repeat: { every: "day", until: "2026-12-02" } }, fivePm), "past");
  });
});
