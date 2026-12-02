import { Inject, Injectable } from "@nestjs/common";
import { scheduledTask, seriesDueCutoff } from "../domain/task-repeat-next";
import { TASK_REPEAT_STORE, type TaskRepeatStore } from "./task-repeat-ports";

/**
 * Relógio da série: a tarefa que se repete ganha a próxima quando chega o dia do prazo, mesmo que ninguém tenha
 * concluído a atual. Antes a série só andava ao concluir (TaskRepeats.afterSave): tarefa esquecida parava a
 * série e os lembretes dos dias seguintes.
 */
@Injectable()
export class TaskRepeatSchedule {
  constructor(@Inject(TASK_REPEAT_STORE) private readonly store: TaskRepeatStore) {}

  /**
   * Uma volta: cria a próxima de cada série cujo prazo da última tarefa é hoje ou já passou. Devolve quantas nasceram.
   * @example await schedule.advance(new Date()) // 1
   */
  async advance(now: Date): Promise<number> {
    const tails = await this.store.seriesTails(seriesDueCutoff(now));
    let created = 0;
    for (const tail of tails) {
      const next = scheduledTask(tail.source, now);
      if (next && (await this.store.insertNext(tail.id, next, tail.source.repeat))) created += 1;
    }
    return created;
  }
}
