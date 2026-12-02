import { useState } from "react";
import type { RecordDto } from "@manutencao/shared";
import { errorMessage } from "../../../app/http";
import { Icon } from "../../../design/ui/icons";
import { useToast } from "../../../design/ui/toast";
import { useTaskReminders } from "../data/reminders";
import { useSaveWhen } from "../data/when";
import { todayDay } from "../model/board";
import { reminderText, sortedByFire } from "../model/reminders";
import { whenOfRecord, whenSummary, type WhenDraft } from "../model/when";
import { recordNoteText, recordValueText } from "./record-text";
import { WhenSheet } from "./when-sheet";

// O "Quando" fechado: uma linha com o resumo (dia e horário · repetição · lembrete) que abre a folha ao tocar.

function dayTone(when: WhenDraft, today: string): string {
  if (!when.day) return "text-muted";
  if (when.day < today) return "text-danger";
  return when.day === today ? "text-accent" : "text-app";
}

/**
 * Etiqueta do cartão de adicionar tarefa: mostra o resumo e abre a folha; o Pronto só muda o rascunho.
 * Ex.: `<WhenChip when={when} today={today} onChange={setWhen} />`
 */
export function WhenChip({ when, today, onChange }: { when: WhenDraft; today: string; onChange: (when: WhenDraft) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-label={`Quando: ${whenSummary(when, today)}`}
        onClick={() => setOpen(true)}
        className={`inline-flex min-h-8 max-w-full items-center gap-1.5 rounded-md px-2 py-1 text-[13px] border border-line bg-surface transition hover:bg-chip ${dayTone(when, today)}`}
      >
        <Icon name="calendar" className="h-3.5 w-3.5" />
        <span className="truncate">{when.day || when.repeat || when.reminders.length ? whenSummary(when, today) : "Quando"}</span>
      </button>
      {open ? (
        <WhenSheet
          initial={when}
          today={today}
          onCancel={() => setOpen(false)}
          onDone={(draft) => {
            onChange(draft);
            setOpen(false);
          }}
        />
      ) : null}
    </>
  );
}

function SavedReminders({ record }: { record: RecordDto }) {
  const reminders = useTaskReminders(record.id);
  const today = todayDay();
  const saved = sortedByFire(reminders.data ?? [], record);
  if (saved.length === 0) return null;
  return (
    <ul className="flex w-full flex-col gap-1 pl-6">
      {saved.map((reminder) => {
        const text = reminderText(reminder, record, today);
        return (
          <li key={reminder.id} className={`flex items-center gap-1.5 ${recordNoteText} text-muted`}>
            <Icon name="bell" className="h-3.5 w-3.5 text-accent" />
            <span className="tabular-nums text-app">{text.title}</span>
            <span>· {text.detail}</span>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Quando da ficha da tarefa: o resumo, os lembretes gravados embaixo e a folha que grava tudo no Pronto.
 * Ex.: `<TaskWhenRow record={record} />`
 */
export function TaskWhenRow({ record }: { record: RecordDto }) {
  const [open, setOpen] = useState(false);
  const reminders = useTaskReminders(record.id);
  const save = useSaveWhen(record);
  const toast = useToast();
  const today = todayDay();
  const saved = reminders.data ?? [];
  const current = whenOfRecord(record, saved);
  const done = (when: WhenDraft) =>
    save.mutate({ saved, when }, { onSuccess: () => setOpen(false), onError: (error) => toast({ text: errorMessage(error) }) });
  return (
    <div className="flex w-full flex-col gap-1.5">
      <button type="button" onClick={() => setOpen(true)} className={`-ml-1 flex min-h-11 items-center gap-2 rounded-md px-1 py-1 text-left ${recordValueText} ${dayTone(current, today)} hover:bg-card`}>
        <Icon name="calendar" className="h-4 w-4" />
        <span className="flex-1">{whenSummary(current, today)}</span>
        <Icon name="chevron" className="h-3.5 w-3.5 text-muted" />
      </button>
      <SavedReminders record={record} />
      {open ? <WhenSheet initial={current} today={today} busy={save.isPending} onCancel={() => setOpen(false)} onDone={done} /> : null}
    </div>
  );
}
