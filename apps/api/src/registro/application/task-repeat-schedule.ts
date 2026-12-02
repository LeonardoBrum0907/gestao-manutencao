import { Inject, Injectable } from "@nestjs/common";
import { rolledDue, seriesRollCutoff } from "../domain/task-repeat-next";
import { TASK_REPEAT_STORE, type TaskRepeatStore } from "./task-repeat-ports";

/**
 * Relógio da série: a tarefa que se repete e ninguém concluiu rola para o próximo dia da regra quando o dia do
 * prazo acaba (0h). É a mesma tarefa com prazo novo, não uma cópia, para a lista não acumular a mesma tarefa
 * atrasada. Antes a série só andava ao concluir (TaskRepeats.afterSave): tarefa esquecida parava a série e os
 * lembretes dos dias seguintes.
 */
@Injectable()
export class TaskRepeatSchedule {
  constructor(@Inject(TASK_REPEAT_STORE) private readonly store: TaskRepeatStore) {}

  /**
   * Uma volta: rola cada tarefa da série cujo dia do prazo já acabou sem conclusão. Devolve quantas rolaram.
   * @example await schedule.advance(new Date()) // 1
   */
  async advance(now: Date): Promise<number> {
    const tails = await this.store.seriesTails(seriesRollCutoff(now));
    let rolled = 0;
    for (const tail of tails) {
      const due = rolledDue(tail.source, now);
      if (due && (await this.store.rollDue(tail.id, due))) rolled += 1;
    }
    return rolled;
  }
}
