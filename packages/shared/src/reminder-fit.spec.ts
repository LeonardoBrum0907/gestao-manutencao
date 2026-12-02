import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { reminderMisfit, type ReminderTask } from "./reminder-fit";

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
