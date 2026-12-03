import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { startsAtEdge, swipeAxis, swipeOffset, swipeRelease, swipeSide, swipeThreshold } from "./swipe";

const both = { complete: true, remove: true };

describe("swipeAxis", () => {
  it("espera o dedo andar antes de decidir", () => {
    assert.equal(swipeAxis(6, 2, 50), "undecided");
  });

  it("de lado e rápido é o gesto", () => {
    assert.equal(swipeAxis(14, 3, 80), "horizontal");
  });

  it("de pé é rolagem", () => {
    assert.equal(swipeAxis(4, 12, 80), "vertical");
  });

  it("depois de segurar o dedo é do arrastar para reordenar", () => {
    assert.equal(swipeAxis(14, 0, 260), "ignored");
  });

  it("na diagonal não arrisca", () => {
    assert.equal(swipeAxis(14, 11, 80), "ignored");
  });
});

describe("startsAtEdge", () => {
  it("as bordas são do voltar do sistema", () => {
    assert.equal(startsAtEdge(10, 390), true);
    assert.equal(startsAtEdge(380, 390), true);
    assert.equal(startsAtEdge(200, 390), false);
  });
});

describe("swipeThreshold", () => {
  it("é um terço e pouco da linha, com um mínimo", () => {
    assert.equal(swipeThreshold(400), 140);
    assert.equal(swipeThreshold(100), 72);
  });
});

describe("swipeSide", () => {
  it("direita conclui, esquerda exclui", () => {
    assert.equal(swipeSide(30, both), "complete");
    assert.equal(swipeSide(-30, both), "remove");
  });

  it("lado travado não mostra nada", () => {
    assert.equal(swipeSide(30, { complete: false, remove: true }), null);
    assert.equal(swipeSide(0, both), null);
  });
});

describe("swipeOffset", () => {
  it("não passa da largura da linha", () => {
    assert.equal(swipeOffset(-500, 390, both), -390);
    assert.equal(swipeOffset(120, 390, both), 120);
  });

  it("fica parada para o lado travado", () => {
    assert.equal(swipeOffset(120, 390, { complete: false, remove: true }), 0);
  });
});

describe("swipeRelease", () => {
  it("solta antes do limite e a linha volta", () => {
    assert.equal(swipeRelease(100, 400, both), null);
  });

  it("passa do limite e faz a ação do lado", () => {
    assert.equal(swipeRelease(150, 400, both), "complete");
    assert.equal(swipeRelease(-150, 400, both), "remove");
  });

  it("lado travado não faz nada mesmo longe", () => {
    assert.equal(swipeRelease(300, 400, { complete: false, remove: true }), null);
  });
});
