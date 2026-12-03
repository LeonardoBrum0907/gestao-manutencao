import { useState, useSyncExternalStore } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { BoardItemDto, RemovalCheckDto } from "@manutencao/shared";
import { api, errorMessage } from "../../../app/http";
import { useToast } from "../../../design/ui/toast";
import { forgetDeletedRecord } from "../data/records";
import { PendingRemovals, windowTimer } from "../model/pending-removals";
import type { SwipeSide, SwipeSides } from "../model/swipe";
import { RecordRemoveDialog } from "./RecordRemoveDialog";

// O que o gesto de arrastar faz numa tarefa do Meu Dia e da Agenda. Concluir usa o mesmo caminho do
// círculo (com Desfazer). Excluir esconde na hora e só exclui no servidor depois do Desfazer sumir; tarefa
// com algo ligado (anexo, RP, histórico) pergunta antes, como no menu.

const UNDO_MS = 5000;

// Uma fila só para o app todo: trocar de tela não perde a exclusão que está esperando.
const pendingTaskRemovals = new PendingRemovals(windowTimer);

// Fora do componente: o useSyncExternalStore assina de novo quando a função muda.
const subscribeHidden = (listener: () => void) => pendingTaskRemovals.subscribe(listener);
const readHidden = () => pendingTaskRemovals.hidden();

/** Ids escondidos à espera de excluir. As listas tiram esses da tela. */
export function useHiddenTasks(): ReadonlySet<string> {
  return useSyncExternalStore(subscribeHidden, readHidden);
}

/** Lados liberados: concluída não conclui de novo; problema espelho de RP fecha pelo RP. */
export function taskSwipeSides(item: BoardItemDto): SwipeSides {
  return { complete: item.status !== "done" && item.origin !== "rp", remove: true };
}

function useTaskRemoval() {
  const client = useQueryClient();
  const toast = useToast();
  return (item: BoardItemDto) => {
    pendingTaskRemovals.schedule(item.id, UNDO_MS, async () => {
      try {
        await api(`/api/records/${item.id}`, { method: "DELETE" });
        forgetDeletedRecord(client, item.id);
      } catch (error) {
        toast({ text: errorMessage(error) });
        throw error;
      }
    });
    toast({ text: "Tarefa excluída.", ms: UNDO_MS, action: { label: "Desfazer", run: () => pendingTaskRemovals.undo(item.id) } });
  };
}

/**
 * Liga o gesto às ações. `toggle` é o concluir do círculo da tela (useTaskToggle).
 * @example const swipe = useTaskSwipe(toggle); <SwipeRow sides={taskSwipeSides(item)} onSwipe={(side) => swipe.onSwipe(item, side)}>…</SwipeRow>{swipe.dialog}
 */
export function useTaskSwipe(toggle: (item: BoardItemDto) => void) {
  const toast = useToast();
  const removeLater = useTaskRemoval();
  const [asking, setAsking] = useState<BoardItemDto | null>(null);

  async function remove(item: BoardItemDto) {
    try {
      const check = await api<RemovalCheckDto>(`/api/records/${item.id}/removal`);
      if (!check.canRemove || check.warnings.length > 0) return setAsking(item);
      removeLater(item);
    } catch (error) {
      toast({ text: errorMessage(error) });
    }
  }

  async function onSwipe(item: BoardItemDto, side: SwipeSide) {
    if (side === "complete") return toggle(item);
    await remove(item);
  }

  const dialog = asking ? <RecordRemoveDialog record={asking} onCancel={() => setAsking(null)} onDeleted={() => setAsking(null)} /> : null;
  return { onSwipe, dialog };
}
