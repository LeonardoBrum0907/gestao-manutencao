import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { swipeToastText } from "./swipe-text";

describe("swipeToastText", () => {
  it("concorda com o tipo do registro", () => {
    assert.equal(swipeToastText("task", "complete"), "Tarefa concluída.");
    assert.equal(swipeToastText("problem", "remove"), "Problema excluído.");
    assert.equal(swipeToastText("feedback", "remove"), "Observação excluída.");
    assert.equal(swipeToastText("problem", "complete"), "Problema concluído.");
  });
});
