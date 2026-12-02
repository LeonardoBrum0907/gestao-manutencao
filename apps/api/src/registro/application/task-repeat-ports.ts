import type { RecordStatus, RecordType } from "@manutencao/shared";
import type { NextTask, RepeatSource, RolledDue } from "../domain/task-repeat-next";

/** O registro recém-salvo, visto pela repetição: sem regra, source é nulo. */
export type RepeatCandidate = {
  type: RecordType;
  status: RecordStatus;
  // Já nasceu a próxima desta tarefa (concluída antes, reaberta e concluída de novo).
  hasNext: boolean;
  source: RepeatSource | null;
};

/** A última tarefa aberta de uma série, ainda sem a próxima. */
export type SeriesTail = { id: string; source: RepeatSource };

export interface TaskRepeatStore {
  candidate(id: string): Promise<RepeatCandidate | null>;
  /** Tarefas abertas ou em andamento, com regra e prazo antes de `dueBefore`, que ainda não têm a próxima. */
  seriesTails(dueBefore: Date): Promise<SeriesTail[]>;
  /**
   * Muda o prazo da mesma tarefa de `due.from` para `due.to`, se ela segue aberta com esse prazo. O lembrete fixo
   * anda o mesmo tanto e o "Adiar 1 h" se apaga; o "antes do prazo" acompanha sozinho. Diz se mudou.
   */
  rollDue(id: string, due: RolledDue): Promise<boolean>;
  /** Grava a próxima ligada à anterior; nulo se outra gravação já fez nascer a próxima. */
  insertNext(previousId: string, next: NextTask, repeat: RepeatSource["repeat"]): Promise<string | null>;
  /** Apaga a próxima se ela ainda está aberta e sem anexo; diz se apagou. */
  removeOpenNext(previousId: string): Promise<boolean>;
}

export const TASK_REPEAT_STORE = Symbol("TASK_REPEAT_STORE");
