import { useState } from "react";
import { reminderMisfit, type ReminderMisfit, type ReminderTask, type TaskReminderBody } from "@manutencao/shared";
import { TimeInput } from "../../../design/ui/time-input";
import { nextDay } from "../model/board";
import { dueAtWithClock } from "../model/due-time";

// "Outro dia e horário" da folha do Quando: um lembrete de hora marcada, fora dos atalhos.

const MISFIT_TEXT: Record<ReminderMisfit, string> = {
  past: "Esse horário já passou.",
  before_previous: "Nesta tarefa que se repete, esse horário cai na vez anterior e não tocaria nas próximas.",
};

/**
 * Dia e hora de um lembrete avulso; Adicionar entrega o lembrete ao rascunho do Quando.
 * Ex.: `<CustomReminderPick task={whenTask(draft)} today={today} disabled={full} onAdd={(body) => setDraft(toggleReminder(draft, body))} />`
 */
export function CustomReminderPick({ task, today, disabled, onAdd }: { task: ReminderTask; today: string; disabled: boolean; onAdd: (body: TaskReminderBody) => void }) {
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState(() => nextDay(today));
  const [clock, setClock] = useState("07:00");
  if (!open) {
    return (
      <button type="button" disabled={disabled} onClick={() => setOpen(true)} className="min-h-11 self-start rounded-control px-1 text-[15px] font-semibold text-accent disabled:opacity-45">
        + Outro dia e horário
      </button>
    );
  }
  const at = clock ? dueAtWithClock(day, clock) : null;
  const misfit = at ? reminderMisfit({ kind: "at", at, minutesBefore: null }, task, new Date()) : null;
  const add = () => {
    if (!at) return;
    onAdd({ kind: "at", at });
    setOpen(false);
  };
  return (
    <div className="flex flex-col gap-2 rounded-control border border-line bg-surface p-3">
      <div className="flex flex-wrap items-center gap-2">
        <input type="date" aria-label="Dia do lembrete" value={day} onChange={(event) => event.target.value && setDay(event.target.value)} className="h-11 rounded-control border border-line bg-card px-3 text-[15px] text-app" />
        <div className="w-32">
          <TimeInput aria-label="Hora do lembrete" value={clock} onChange={setClock} />
        </div>
      </div>
      {misfit ? <p className="text-[13px] text-danger">{MISFIT_TEXT[misfit]}</p> : null}
      <button type="button" disabled={!at || misfit !== null || disabled} onClick={add} className="h-11 rounded-control bg-accent text-[15px] font-semibold text-accent-contrast disabled:opacity-45">
        Adicionar lembrete
      </button>
    </div>
  );
}
