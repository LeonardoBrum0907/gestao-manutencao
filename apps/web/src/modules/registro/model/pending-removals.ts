// Exclusão com Desfazer: o registro some da lista na hora, mas o servidor só exclui depois de alguns
// segundos. Excluir no servidor é definitivo (apaga anexos), então o Desfazer só cancela o que ainda não foi.

export type RemovalTimer = {
  start: (run: () => void, ms: number) => number;
  stop: (handle: number) => void;
};

/** Relógio do navegador. Os testes passam um falso. */
export const windowTimer: RemovalTimer = {
  start: (run, ms) => window.setTimeout(run, ms),
  stop: (handle) => window.clearTimeout(handle),
};

/**
 * Registros escondidos esperando a hora de excluir. Fica fora das telas: trocar de tela não perde a
 * exclusão nem mostra de novo o que foi escondido. Excluído com sucesso continua escondido (o id não volta
 * a existir); se a exclusão falhar, o registro reaparece.
 * @example
 * const pending = new PendingRemovals(windowTimer);
 * pending.schedule("r1", 5000, () => deleteRecord("r1"));
 * pending.undo("r1"); // true: não exclui
 */
export class PendingRemovals {
  private readonly handles = new Map<string, number>();
  private readonly hiddenIds = new Set<string>();
  private readonly listeners = new Set<() => void>();
  private snapshot: ReadonlySet<string> = new Set();

  constructor(private readonly timer: RemovalTimer) {}

  /** Esconde agora e roda `commit` depois de `ms`. */
  schedule(id: string, ms: number, commit: () => Promise<void>): void {
    this.undo(id);
    const handle = this.timer.start(() => this.run(id, commit), ms);
    this.handles.set(id, handle);
    this.hiddenIds.add(id);
    this.publish();
  }

  /** Cancela a exclusão que ainda não rodou e mostra o registro de novo. Falso se já tinha rodado ou não havia. */
  undo(id: string): boolean {
    const handle = this.handles.get(id);
    if (handle === undefined) return false;
    this.timer.stop(handle);
    this.handles.delete(id);
    this.show(id);
    return true;
  }

  /** Ids escondidos agora. O mesmo objeto até a próxima mudança (serve ao useSyncExternalStore). */
  hidden(): ReadonlySet<string> {
    return this.snapshot;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private run(id: string, commit: () => Promise<void>): void {
    this.handles.delete(id);
    commit().catch(() => this.show(id));
  }

  private show(id: string): void {
    this.hiddenIds.delete(id);
    this.publish();
  }

  private publish(): void {
    this.snapshot = new Set(this.hiddenIds);
    this.listeners.forEach((listener) => listener());
  }
}
