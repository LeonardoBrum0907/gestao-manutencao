import type { TaskRepeat } from "@manutencao/shared";
import type { NextTask, RolledDue } from "../domain/task-repeat-next";
import type { RepeatCandidate, SeriesTail, TaskRepeatStore } from "./task-repeat-ports";

/** Tarefas em memória para os testes da repetição. */
export class FakeTaskRepeatStore implements TaskRepeatStore {
  readonly candidates = new Map<string, RepeatCandidate>();
  readonly inserted: { previousId: string; next: NextTask; repeat: TaskRepeat }[] = [];
  readonly removedNextOf: string[] = [];
  readonly rolled: { id: string; due: RolledDue }[] = [];

  async candidate(id: string): Promise<RepeatCandidate | null> {
    return this.candidates.get(id) ?? null;
  }

  async seriesTails(dueBefore: Date): Promise<SeriesTail[]> {
    return [...this.candidates].flatMap(([id, found]): SeriesTail[] => {
      const { source } = found;
      if (found.type !== "task" || found.status === "done" || found.hasNext || !source?.dueAt) return [];
      return source.dueAt < dueBefore ? [{ id, source }] : [];
    });
  }

  async rollDue(id: string, due: RolledDue): Promise<boolean> {
    const found = this.candidates.get(id);
    if (!found?.source || found.status === "done" || found.source.dueAt?.getTime() !== due.from.getTime()) return false;
    this.rolled.push({ id, due });
    this.candidates.set(id, { ...found, source: { ...found.source, dueAt: due.to } });
    return true;
  }

  async insertNext(previousId: string, next: NextTask, repeat: TaskRepeat): Promise<string | null> {
    this.inserted.push({ previousId, next, repeat });
    const found = this.candidates.get(previousId);
    if (found) this.candidates.set(previousId, { ...found, hasNext: true });
    return `next-of-${previousId}`;
  }

  async removeOpenNext(previousId: string): Promise<boolean> {
    this.removedNextOf.push(previousId);
    const found = this.candidates.get(previousId);
    if (found) this.candidates.set(previousId, { ...found, hasNext: false });
    return true;
  }
}
