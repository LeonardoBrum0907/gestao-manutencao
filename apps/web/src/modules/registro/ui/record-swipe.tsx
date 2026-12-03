import { useState, useSyncExternalStore } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { RecordListItemDto, RemovalCheckDto } from "@manutencao/shared";
import { api, errorMessage } from "../../../app/http";
import { useToast } from "../../../design/ui/toast";
import { useBoardChange } from "../data/board";
import { forgetDeletedRecord } from "../data/records";
import { PendingRemovals, windowTimer } from "../model/pending-removals";
import type { SwipeSide, SwipeSides } from "../model/swipe";
import { swipeToastText } from "../model/swipe-text";
import { RecordRemoveDialog } from "./RecordRemoveDialog";

// O que o gesto de arrastar faz num registro (Meu Dia, Agenda e Registros). Concluir tem Desfazer.
// Excluir esconde na hora e só exclui no servidor depois do Desfazer sumir; registro com algo ligado
// (anexo, RP, histórico) pergunta antes, como no menu.

/** O que o gesto precisa saber do registro. Serve à tarefa do quadro e à linha de Registros. */
export type SwipeRecord = Pick<RecordListItemDto, "id" | "type" | "body" | "status" | "origin">;

const UNDO_MS = 5000;

// Uma fila só para o app todo: trocar de tela não perde a exclusão que está esperando.
const pendingRemovals = new PendingRemovals(windowTimer);

// Fora do componente: o useSyncExternalStore assina de novo quando a função muda.
const subscribeHidden = (listener: () => void) => pendingRemovals.subscribe(listener);
const readHidden = () => pendingRemovals.hidden();

/** Ids escondidos à espera de excluir. As listas tiram esses da tela. */
export function useHiddenRecords(): ReadonlySet<string> {
  return useSyncExternalStore(subscribeHidden, readHidden);
}

/** Lados liberados: concluído não conclui de novo; problema espelho de RP fecha pelo RP. */
export function recordSwipeSides(record: SwipeRecord): SwipeSides {
  return { complete: record.status !== "done" && record.origin !== "rp", remove: true };
}

function useRemoveLater() {
  const client = useQueryClient();
  const toast = useToast();
  return (record: SwipeRecord) => {
    pendingRemovals.schedule(record.id, UNDO_MS, async () => {
      try {
        await api(`/api/records/${record.id}`, { method: "DELETE" });
        forgetDeletedRecord(client, record.id);
      } catch (error) {
        toast({ text: errorMessage(error) });
        throw error;
      }
    });
    const undo = { label: "Desfazer", run: () => pendingRemovals.undo(record.id) };
    toast({ text: swipeToastText(record.type, "remove"), ms: UNDO_MS, action: undo });
  };
}

/**
 * Concluir pela linha de Registros, com Desfazer que volta a situação de antes. O Meu Dia e a Agenda
 * usam o concluir do círculo (useTaskToggle), que já faz a linha sumir devagar.
 * @example const complete = useRecordComplete(); complete(row);
 */
export function useRecordComplete() {
  const change = useBoardChange();
  const toast = useToast();
  return (record: SwipeRecord) => {
    const before = record.status;
    const undo = { label: "Desfazer", run: () => change.mutate({ id: record.id, change: { status: before } }) };
    change.mutate(
      { id: record.id, change: { status: "done" } },
      {
        onSuccess: () => toast({ text: swipeToastText(record.type, "complete"), action: undo }),
        onError: (error) => toast({ text: errorMessage(error) }),
      },
    );
  };
}

/**
 * Liga o gesto às ações. `complete` é o concluir da tela.
 * @example const swipe = useRecordSwipe(toggle); <SwipeRow sides={recordSwipeSides(item)} onSwipe={(side) => swipe.onSwipe(item, side)}>…</SwipeRow>{swipe.dialog}
 */
export function useRecordSwipe<T extends SwipeRecord>(complete: (record: T) => void) {
  const toast = useToast();
  const removeLater = useRemoveLater();
  const [asking, setAsking] = useState<SwipeRecord | null>(null);

  async function remove(record: T) {
    try {
      const check = await api<RemovalCheckDto>(`/api/records/${record.id}/removal`);
      if (!check.canRemove || check.warnings.length > 0) return setAsking(record);
      removeLater(record);
    } catch (error) {
      toast({ text: errorMessage(error) });
    }
  }

  async function onSwipe(record: T, side: SwipeSide) {
    if (side === "complete") return complete(record);
    await remove(record);
  }

  const dialog = asking ? <RecordRemoveDialog record={asking} onCancel={() => setAsking(null)} onDeleted={() => setAsking(null)} /> : null;
  return { onSwipe, dialog };
}
