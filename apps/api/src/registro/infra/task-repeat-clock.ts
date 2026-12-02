import { Injectable, type OnModuleDestroy, type OnModuleInit } from "@nestjs/common";
import { TaskRepeatSchedule } from "../application/task-repeat-schedule";

const TICK_MS = 60 * 1000;

/**
 * Relógio das tarefas que se repetem: confere a cada minuto, dentro da API, como o relógio dos lembretes
 * (ReminderClock). A próxima nasce à 0h do dia do prazo, antes do lembrete dela. Uma volta não começa enquanto a
 * anterior roda; com mais de uma instância, repeatOfId único impede duas próximas (ADR 0010).
 */
@Injectable()
export class TaskRepeatClock implements OnModuleInit, OnModuleDestroy {
  private timer: NodeJS.Timeout | null = null;
  private running = false;

  constructor(private readonly schedule: TaskRepeatSchedule) {}

  onModuleInit(): void {
    this.timer = setInterval(() => void this.turn(), TICK_MS);
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  private async turn(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      const created = await this.schedule.advance(new Date());
      if (created > 0) console.log(JSON.stringify({ event: "task_repeats_created", created }));
    } catch (error) {
      console.warn(JSON.stringify({ event: "task_repeats_failed", message: error instanceof Error ? error.message : String(error) }));
    } finally {
      this.running = false;
    }
  }
}
