import type { PushMessage, PushSendResultDto, ReminderTask, TaskReminderDto } from "@manutencao/shared";
import type { ReminderWrite } from "../domain/reminder-input";
import type { ReminderCandidate } from "../domain/reminder-schedule";

/** O registro visto por quem cria lembrete. */
export type ReminderRecord = ReminderTask & { type: string; reminders: number };

export interface ReminderStore {
  /** Tipo do registro (só tarefa tem lembrete), quantos lembretes ele já tem, prazo e repetição; nulo se não existe. */
  task(recordId: string): Promise<ReminderRecord | null>;
  list(recordId: string): Promise<TaskReminderDto[]>;
  add(recordId: string, write: ReminderWrite): Promise<TaskReminderDto>;
  remove(id: string): Promise<boolean>;
  snooze(id: string, until: Date): Promise<boolean>;
  /** Lembretes de tarefas ainda por fazer, com o prazo delas. */
  candidates(): Promise<ReminderCandidate[]>;
  markSent(id: string, fireAt: Date): Promise<void>;
}

/** Envio para os aparelhos inscritos (PushDevices do módulo de avisos). */
export interface ReminderPush {
  deliver(message: PushMessage, now: Date): Promise<PushSendResultDto>;
}

export const REMINDER_STORE = Symbol("REMINDER_STORE");
export const REMINDER_PUSH = Symbol("REMINDER_PUSH");
