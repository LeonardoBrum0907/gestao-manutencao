import type { RecordType } from "@manutencao/shared";

// Aviso depois do gesto de arrastar, com o gênero certo de cada tipo de registro.

const NAMES: Record<RecordType, { noun: string; female: boolean }> = {
  task: { noun: "Tarefa", female: true },
  problem: { noun: "Problema", female: false },
  feedback: { noun: "Observação", female: true },
  entry: { noun: "Rascunho", female: false },
};

/**
 * Texto do aviso depois de concluir ou excluir arrastando.
 * @example swipeToastText("problem", "remove") // "Problema excluído."
 */
export function swipeToastText(type: RecordType, action: "complete" | "remove"): string {
  const { noun, female } = NAMES[type];
  const verb = action === "complete" ? "concluíd" : "excluíd";
  return `${noun} ${verb}${female ? "a" : "o"}.`;
}
