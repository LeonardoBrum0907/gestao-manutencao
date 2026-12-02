import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { nextRepeatDay, readTaskRepeat, repeatDayAfter, repeatDaysBetween, repeatFallsOn, rolledRepeatDay, taskRepeatLabel, type TaskRepeat } from "./task-repeat";

// 2026-11-02 é segunda-feira.
const mondays: TaskRepeat = { every: "week", interval: 1, weekdays: [1], since: "2026-11-02" };
const biweekly: TaskRepeat = { every: "week", interval: 2, weekdays: [1, 3], since: "2026-11-02" };

describe("repetição: em que dia cai", () => {
  it("dias úteis pulam sábado e domingo", () => {
    assert.equal(repeatDayAfter({ every: "workday" }, "2026-10-30"), "2026-11-02");
  });

  it("toda segunda vai de segunda em segunda", () => {
    assert.equal(repeatDayAfter(mondays, "2026-11-02"), "2026-11-09");
  });

  it("a cada 2 semanas pula a semana do meio, contando da semana em que começou", () => {
    assert.equal(repeatDayAfter(biweekly, "2026-11-02"), "2026-11-04");
    assert.equal(repeatDayAfter(biweekly, "2026-11-04"), "2026-11-16");
    assert.equal(repeatFallsOn(biweekly, "2026-11-09"), false);
  });

  it("todo dia 31 cai no último dia do mês curto", () => {
    const rule: TaskRepeat = { every: "month", dayOfMonth: 31 };
    assert.equal(repeatDayAfter(rule, "2026-10-31"), "2026-11-30");
    assert.equal(repeatDayAfter(rule, "2027-01-31"), "2027-02-28");
  });
});

describe("repetição personalizada", () => {
  it("a cada 3 dias conta a partir do início da série", () => {
    const rule: TaskRepeat = { every: "day", interval: 3, since: "2026-11-02" };
    assert.equal(repeatDayAfter(rule, "2026-11-02"), "2026-11-05");
    assert.equal(repeatDayAfter(rule, "2026-11-06"), "2026-11-08");
  });

  it("a cada 3 semanas pula duas semanas", () => {
    assert.equal(repeatDayAfter({ ...mondays, interval: 3 }, "2026-11-02"), "2026-11-23");
  });

  it("a cada 2 meses no dia 10 pula o mês do meio", () => {
    assert.equal(repeatDayAfter({ every: "month", dayOfMonth: 10, interval: 2, since: "2026-11-10" }, "2026-11-10"), "2027-01-10");
  });

  it("depois da data final a série termina", () => {
    const rule: TaskRepeat = { ...mondays, until: "2026-11-16" };
    assert.equal(nextRepeatDay(rule, "2026-11-09", "2026-11-09"), "2026-11-16");
    assert.equal(nextRepeatDay(rule, "2026-11-16", "2026-11-16"), null);
    assert.deepEqual(repeatDaysBetween(rule, "2026-11-02", "2026-11-01", "2026-11-30"), ["2026-11-09", "2026-11-16"]);
  });
});

describe("repetição: prazo da próxima ao concluir", () => {
  it("concluída no dia vem a próxima segunda", () => {
    assert.equal(nextRepeatDay(mondays, "2026-11-02", "2026-11-02"), "2026-11-09");
  });

  it("concluída adiantada conta a partir do prazo", () => {
    assert.equal(nextRepeatDay(mondays, "2026-11-09", "2026-11-04"), "2026-11-16");
  });

  // Atrasada não pode gerar outra já atrasada: conta a partir de hoje.
  it("concluída atrasada conta a partir de hoje", () => {
    assert.equal(nextRepeatDay(mondays, "2026-10-26", "2026-11-04"), "2026-11-09");
  });

  it("sem prazo conta a partir de hoje", () => {
    assert.equal(nextRepeatDay({ every: "day" }, null, "2026-11-04"), "2026-11-05");
  });
});

describe("repetição: para onde rola a tarefa que ninguém concluiu", () => {
  it("no dia seguinte ao prazo vai para o próximo dia da regra", () => {
    assert.equal(rolledRepeatDay({ every: "day" }, "2026-12-03", "2026-12-04"), "2026-12-04");
    assert.equal(rolledRepeatDay(mondays, "2026-11-02", "2026-11-03"), "2026-11-09");
  });

  // API parada por dias: o prazo vai para hoje, não para um dia já vencido.
  it("prazo que passou há dias vai para o primeiro dia da regra a partir de hoje", () => {
    assert.equal(rolledRepeatDay({ every: "day" }, "2026-11-30", "2026-12-02"), "2026-12-02");
    assert.equal(rolledRepeatDay(mondays, "2026-10-26", "2026-11-04"), "2026-11-09");
  });

  it("série que terminou não dá dia", () => {
    assert.equal(rolledRepeatDay({ every: "day", until: "2026-12-03" }, "2026-12-03", "2026-12-03"), null);
  });
});

describe("repetição: próximas datas na Agenda", () => {
  it("lista só os dias da janela depois do prazo atual", () => {
    assert.deepEqual(repeatDaysBetween(mondays, "2026-11-02", "2026-11-01", "2026-11-30"), ["2026-11-09", "2026-11-16", "2026-11-23", "2026-11-30"]);
  });

  it("janela que começa depois do prazo não repete dias de antes", () => {
    assert.deepEqual(repeatDaysBetween({ every: "day" }, "2026-11-02", "2026-11-05", "2026-11-06"), ["2026-11-05", "2026-11-06"]);
  });
});

describe("repetição: ler e escrever a regra", () => {
  it("aceita semana com dias e ordena sem repetir", () => {
    assert.deepEqual(readTaskRepeat({ every: "week", interval: 1, weekdays: [3, 1, 3], since: "2026-11-02" }), {
      every: "week",
      interval: 1,
      weekdays: [1, 3],
      since: "2026-11-02",
    });
  });

  it("recusa semana sem dia, intervalo fora do limite, a cada N sem início, fim mal escrito e mês 32", () => {
    assert.equal(readTaskRepeat({ every: "week", interval: 1, weekdays: [], since: "2026-11-02" }), null);
    assert.equal(readTaskRepeat({ every: "week", interval: 53, weekdays: [1], since: "2026-11-02" }), null);
    assert.equal(readTaskRepeat({ every: "day", interval: 3 }), null);
    assert.equal(readTaskRepeat({ every: "day", until: "30/11/2026" }), null);
    assert.equal(readTaskRepeat({ every: "month", dayOfMonth: 32 }), null);
    assert.equal(readTaskRepeat("toda segunda"), null);
  });

  it("escreve o rótulo em português", () => {
    assert.equal(taskRepeatLabel(mondays), "Toda segunda");
    assert.equal(taskRepeatLabel({ ...mondays, weekdays: [0] }), "Todo domingo");
    assert.equal(taskRepeatLabel(biweekly), "A cada 2 semanas: seg e qua");
    assert.equal(taskRepeatLabel({ every: "month", dayOfMonth: 5 }), "Todo dia 5 do mês");
    assert.equal(taskRepeatLabel({ every: "day", interval: 3, since: "2026-11-02" }), "A cada 3 dias");
    assert.equal(taskRepeatLabel({ every: "month", dayOfMonth: 5, interval: 2, since: "2026-11-05", until: "2027-06-30" }), "A cada 2 meses no dia 5, até 30/06/2027");
  });

  // Regras gravadas antes do Personalizar continuam lidas igual.
  it("regra simples continua sem os campos novos; a cada 1 some", () => {
    assert.deepEqual(readTaskRepeat({ every: "day" }), { every: "day" });
    assert.deepEqual(readTaskRepeat({ every: "month", dayOfMonth: 5, interval: 1, since: "2026-11-05" }), { every: "month", dayOfMonth: 5 });
    assert.deepEqual(readTaskRepeat({ every: "day", interval: 3, since: "2026-11-02", until: "2026-12-01" }), {
      every: "day",
      interval: 3,
      since: "2026-11-02",
      until: "2026-12-01",
    });
  });
});
