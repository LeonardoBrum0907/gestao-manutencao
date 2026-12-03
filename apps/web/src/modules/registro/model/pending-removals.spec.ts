import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PendingRemovals, type RemovalTimer } from "./pending-removals";

// Relógio que só anda quando o teste manda.
class FakeRemovalTimer implements RemovalTimer {
  private next = 1;
  readonly running = new Map<number, () => void>();

  start(run: () => void, _ms: number): number {
    const handle = this.next++;
    this.running.set(handle, run);
    return handle;
  }

  stop(handle: number): void {
    this.running.delete(handle);
  }

  fireAll(): void {
    const runs = [...this.running.values()];
    this.running.clear();
    runs.forEach((run) => run());
  }
}

function flush(): Promise<void> {
  return new Promise((resolve) => setImmediate(resolve));
}

describe("PendingRemovals", () => {
  it("esconde na hora e só exclui quando o tempo passa", async () => {
    const timer = new FakeRemovalTimer();
    const pending = new PendingRemovals(timer);
    const deleted: string[] = [];
    pending.schedule("r1", 5000, async () => {
      deleted.push("r1");
    });
    assert.deepEqual([...pending.hidden()], ["r1"]);
    assert.deepEqual(deleted, []);
    timer.fireAll();
    await flush();
    assert.deepEqual(deleted, ["r1"]);
    assert.deepEqual([...pending.hidden()], ["r1"]);
  });

  it("desfazer cancela a exclusão e mostra de novo", () => {
    const timer = new FakeRemovalTimer();
    const pending = new PendingRemovals(timer);
    let deleted = false;
    pending.schedule("r1", 5000, async () => {
      deleted = true;
    });
    assert.equal(pending.undo("r1"), true);
    timer.fireAll();
    assert.equal(deleted, false);
    assert.equal(pending.hidden().size, 0);
  });

  it("desfazer depois de excluir não faz nada", async () => {
    const timer = new FakeRemovalTimer();
    const pending = new PendingRemovals(timer);
    pending.schedule("r1", 5000, async () => undefined);
    timer.fireAll();
    await flush();
    assert.equal(pending.undo("r1"), false);
  });

  it("se a exclusão falha, o registro volta", async () => {
    const timer = new FakeRemovalTimer();
    const pending = new PendingRemovals(timer);
    pending.schedule("r1", 5000, () => Promise.reject(new Error("offline")));
    timer.fireAll();
    await flush();
    assert.equal(pending.hidden().has("r1"), false);
  });

  it("avisa quem escuta e mantém o mesmo objeto sem mudança", () => {
    const pending = new PendingRemovals(new FakeRemovalTimer());
    let calls = 0;
    const stop = pending.subscribe(() => calls++);
    const before = pending.hidden();
    assert.equal(pending.hidden(), before);
    pending.schedule("r1", 5000, async () => undefined);
    assert.equal(calls, 1);
    assert.notEqual(pending.hidden(), before);
    stop();
    pending.undo("r1");
    assert.equal(calls, 1);
  });
});
