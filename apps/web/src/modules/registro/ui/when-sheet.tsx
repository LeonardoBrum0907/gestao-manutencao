import { useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useDialogFocus } from "../../../design/ui/dialog";
import { Icon } from "../../../design/ui/icons";
import { TimeInput } from "../../../design/ui/time-input";
import { dayLabel, nextDay } from "../model/board";
import { misfitShortText, presetNote, reminderPresets, skipNote, type ReminderPreset } from "../model/reminder-presets";
import { fireShortText, reminderText } from "../model/reminders";
import { customOfRepeat, repeatOfCustom } from "../model/repeat-custom";
import { REPEAT_CHOICES, choiceOfRepeat, repeatChoiceLabel, repeatOfChoice, type RepeatChoice } from "../model/task-repeat";
import { MAX_WHEN_REMINDERS, draftAsSaved, toggleReminder, whenTask, withRepeat, type WhenDraft } from "../model/when";
import { RepeatCustomPanel, WeekdayToggles } from "./repeat-custom";
import { CustomReminderPick } from "./when-custom-reminder";

// Folha do "Quando" (opção 1 do PR #169): dia, horário, repetição e lembretes juntos, com botões grandes para o
// dedo. No celular sobe de baixo; no computador abre no meio. Nada grava até o Pronto.

const optionClass =
  "min-h-11 rounded-control border px-3 py-2 text-left text-[15px] transition disabled:opacity-45 aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:font-semibold";

function Option({ pressed, disabled, onClick, children }: { pressed: boolean; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={pressed} disabled={disabled} onClick={onClick} className={`${optionClass} border-line bg-surface text-app`}>
      {children}
    </button>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 border-b border-line py-4 last:border-b-0">
      <h3 className="text-[13px] font-semibold uppercase tracking-wide text-muted">{title}</h3>
      {children}
    </section>
  );
}

type PickerInput = HTMLInputElement & { showPicker?: () => void };

function openPicker(input: PickerInput | null) {
  try {
    input?.showPicker?.();
  } catch {
    input?.focus();
  }
}

function DaySection({ draft, today, onChange }: { draft: WhenDraft; today: string; onChange: (day: string | null) => void }) {
  const picker = useRef<PickerInput>(null);
  const tomorrow = nextDay(today);
  const other = draft.day && draft.day !== today && draft.day !== tomorrow ? draft.day : null;
  return (
    <Section title="Dia">
      <div className="grid grid-cols-2 gap-2">
        <Option pressed={draft.day === today} onClick={() => onChange(today)}>Hoje</Option>
        <Option pressed={draft.day === tomorrow} onClick={() => onChange(tomorrow)}>Amanhã</Option>
        <span className="relative grid">
          <Option pressed={other !== null} onClick={() => openPicker(picker.current)}>
            {other ? dayLabel(other, today) : "Outra data…"}
          </Option>
          {/* O campo de data fica por cima, invisível: no celular o toque abre o calendário do aparelho. */}
          <input
            ref={picker}
            type="date"
            aria-label="Outra data"
            value={draft.day ?? ""}
            onClick={(event) => openPicker(event.currentTarget)}
            onChange={(event) => event.target.value && onChange(event.target.value)}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </span>
        <Option pressed={draft.day === null} onClick={() => onChange(null)}>Sem data</Option>
      </div>
    </Section>
  );
}

function ClockSection({ clock, onChange }: { clock: string; onChange: (clock: string) => void }) {
  return (
    <Section title="Horário">
      <div className="flex items-center gap-2">
        <div className="w-40">
          <TimeInput aria-label="Horário do prazo" placeholder="Sem horário" clearable value={clock} onChange={onChange} />
        </div>
        <span className="text-[13px] text-muted">{clock ? "Lembretes contam a partir daqui." : "Sem horário vale o dia inteiro."}</span>
      </div>
    </Section>
  );
}

function RepeatOptions({ draft, today, onChange }: { draft: WhenDraft; today: string; onChange: (draft: WhenDraft) => void }) {
  const anchor = draft.day ?? today;
  const current = draft.repeat;
  const selected = current ? choiceOfRepeat(current) : null;
  const pick = (choice: RepeatChoice | null) => {
    if (choice === null) return onChange(withRepeat(draft, null, today));
    const rule = choice === "custom" ? repeatOfCustom(customOfRepeat(current, anchor)) : repeatOfChoice(choice, anchor);
    onChange(withRepeat(draft, rule, today));
  };
  return (
    <div className="grid grid-cols-2 gap-2">
      <Option pressed={current === null} onClick={() => pick(null)}>Não repete</Option>
      {REPEAT_CHOICES.map((choice) => (
        <Option key={choice} pressed={selected === choice} onClick={() => pick(choice)}>
          {repeatChoiceLabel(choice, current, anchor)}
        </Option>
      ))}
    </div>
  );
}

function RepeatSection({ draft, today, onChange }: { draft: WhenDraft; today: string; onChange: (draft: WhenDraft) => void }) {
  const current = draft.repeat;
  const choice = current ? choiceOfRepeat(current) : null;
  const anchor = draft.day ?? today;
  return (
    <Section title="Repetir">
      <RepeatOptions draft={draft} today={today} onChange={onChange} />
      {current && choice === "custom" ? <RepeatCustomPanel rule={current} anchor={anchor} onChange={(repeat) => onChange({ ...draft, repeat })} /> : null}
      {current?.every === "week" && choice !== "custom" ? (
        <WeekdayToggles weekdays={current.weekdays} onChange={(weekdays) => onChange({ ...draft, repeat: { ...current, weekdays } })} />
      ) : null}
    </Section>
  );
}

function PresetOption({ preset, today, full, onPick }: { preset: ReminderPreset; today: string; full: boolean; onPick: () => void }) {
  const chosen = preset.savedId !== null;
  const hint = preset.misfit ? misfitShortText(preset.misfit) : fireShortText(preset.fireAt, today);
  return (
    <Option pressed={chosen} disabled={!chosen && (preset.misfit !== null || full)} onClick={onPick}>
      <span className="flex items-center justify-between gap-2">
        <span>{preset.label}</span>
        <span className="text-[12px] font-normal tabular-nums text-muted">{hint}</span>
      </span>
    </Option>
  );
}

// Lembrete escolhido que não é um dos atalhos (hora marcada da ficha antiga): aparece para poder tirar.
function ExtraReminders({ draft, presets, today, onChange }: { draft: WhenDraft; presets: ReminderPreset[]; today: string; onChange: (draft: WhenDraft) => void }) {
  const fromPresets = new Set(presets.map((preset) => preset.savedId).filter((id) => id !== null));
  const extras = draftAsSaved(draft).filter((reminder) => !fromPresets.has(reminder.id));
  return extras.map((reminder) => (
    <Option key={reminder.id} pressed onClick={() => onChange({ ...draft, reminders: draft.reminders.filter((_, at) => `rascunho-${at}` !== reminder.id) })}>
      <span className="flex items-center justify-between gap-2">
        <span>{reminderText(reminder, whenTask(draft), today).title}</span>
        <Icon name="close" className="h-4 w-4 text-muted" />
      </span>
    </Option>
  ));
}

function ReminderSection({ draft, today, onChange }: { draft: WhenDraft; today: string; onChange: (draft: WhenDraft) => void }) {
  const task = whenTask(draft);
  const presets = reminderPresets(task, draftAsSaved(draft), new Date(), today);
  const full = draft.reminders.length >= MAX_WHEN_REMINDERS;
  const notes = [presetNote(task), skipNote(presets), full ? `Até ${MAX_WHEN_REMINDERS} lembretes por tarefa.` : null];
  return (
    <Section title="Lembrete">
      <div className="grid grid-cols-2 gap-2">
        {presets.map((preset) => <PresetOption key={preset.key} preset={preset} today={today} full={full} onPick={() => onChange(toggleReminder(draft, preset.body))} />)}
        <ExtraReminders draft={draft} presets={presets} today={today} onChange={onChange} />
      </div>
      {notes.filter((note) => note !== null).map((note) => <p key={note} className="text-[13px] text-muted">{note}</p>)}
      <CustomReminderPick task={task} today={today} disabled={full} onAdd={(body) => onChange(toggleReminder(draft, body))} />
    </Section>
  );
}

function SheetFooter({ busy, onCancel, onDone }: { busy: boolean; onCancel: () => void; onDone: () => void }) {
  return (
    <footer className="flex gap-2 border-t border-line px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
      <button type="button" onClick={onCancel} className="h-12 flex-1 rounded-control border border-line bg-chip text-[15px] font-semibold text-app">
        Cancelar
      </button>
      <button type="button" disabled={busy} onClick={onDone} className="h-12 flex-[2] rounded-control bg-accent text-[15px] font-semibold text-accent-contrast disabled:opacity-50">
        {busy ? "Gravando…" : "Pronto"}
      </button>
    </footer>
  );
}

type WhenSheetProps = { initial: WhenDraft; today: string; busy?: boolean; onCancel: () => void; onDone: (draft: WhenDraft) => void };

/**
 * Folha do Quando: muda o rascunho e entrega tudo no Pronto. Cancelar, Esc ou tocar fora desistem.
 * Ex.: `<WhenSheet initial={whenOfRecord(record, saved)} today={today} onCancel={close} onDone={(draft) => save(draft)} />`
 */
export function WhenSheet({ initial, today, busy = false, onCancel, onDone }: WhenSheetProps) {
  const [draft, setDraft] = useState(initial);
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  useDialogFocus(true, onCancel, panelRef, { focusField: false });
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div className="absolute inset-0 bg-overlay" onClick={onCancel} />
      <div ref={panelRef} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className="relative z-10 flex max-h-[90dvh] w-full flex-col rounded-t-card border-t border-line bg-card shadow-card focus-visible:outline-none sm:max-w-lg sm:rounded-xl sm:border">
        <span className="mx-auto mt-2 h-1 w-10 rounded-full bg-line sm:hidden" aria-hidden />
        <h2 id={titleId} className="px-4 pt-2 text-[17px] font-semibold text-app sm:pt-4">Quando</h2>
        <div className="min-h-0 flex-1 overflow-y-auto px-4">
          <DaySection draft={draft} today={today} onChange={(day) => setDraft({ ...draft, day, clock: day ? draft.clock : "" })} />
          {draft.day ? <ClockSection clock={draft.clock} onChange={(clock) => setDraft({ ...draft, clock })} /> : null}
          <RepeatSection draft={draft} today={today} onChange={setDraft} />
          <ReminderSection draft={draft} today={today} onChange={setDraft} />
        </div>
        <SheetFooter busy={busy} onCancel={onCancel} onDone={() => onDone(draft)} />
      </div>
    </div>,
    document.body,
  );
}
