import { useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { Icon } from "../../../design/ui/icons";
import {
  startsAtEdge,
  swipeAxis,
  swipeOffset,
  swipeRelease,
  swipeSide,
  swipeThreshold,
  type SwipeAxis,
  type SwipeSide,
  type SwipeSides,
} from "../model/swipe";

// Linha que se arrasta para o lado no celular: direita conclui, esquerda exclui. Só com o dedo; no
// computador ficam o círculo e a ficha. O arrastar para reordenar (segurar o dedo) continua igual.

type SwipeStart = { pointer: number; x: number; y: number; at: number; width: number; axis: SwipeAxis; passed: boolean };

// Um toque curto no celular (Android) quando a linha passa do ponto de fazer a ação.
function buzz() {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(8);
}

function followSwipe(start: SwipeStart, moveX: number, moveY: number, elapsed: number): boolean {
  if (start.axis === "undecided") start.axis = swipeAxis(moveX, moveY, elapsed);
  if (start.axis !== "horizontal") return false;
  const passed = Math.abs(moveX) >= swipeThreshold(start.width);
  if (passed && !start.passed) buzz();
  start.passed = passed;
  return true;
}

function useSwipe(sides: SwipeSides, onSwipe: (side: SwipeSide) => Promise<void> | void) {
  const start = useRef<SwipeStart | null>(null);
  const swiped = useRef(false);
  const [offset, setOffset] = useState(0);
  const [live, setLive] = useState(false);

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    // Todo toque novo zera a marca: depois de arrastar o navegador às vezes nem manda o clique.
    swiped.current = false;
    if (event.pointerType !== "touch" || startsAtEdge(event.clientX, window.innerWidth)) return;
    const width = event.currentTarget.offsetWidth;
    start.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, at: event.timeStamp, width, axis: "undecided", passed: false };
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const current = start.current;
    if (!current || current.pointer !== event.pointerId) return;
    const moveX = event.clientX - current.x;
    if (!followSwipe(current, moveX, event.clientY - current.y, event.timeStamp - current.at)) return;
    if (!swiped.current) event.currentTarget.setPointerCapture(event.pointerId);
    swiped.current = true;
    setLive(true);
    setOffset(swipeOffset(moveX, current.width, sides));
  }

  async function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    const current = start.current;
    start.current = null;
    setLive(false);
    if (!current || current.axis !== "horizontal") return;
    const side = swipeRelease(event.clientX - current.x, current.width, sides);
    if (!side) return setOffset(0);
    setOffset(side === "complete" ? current.width : -current.width);
    try {
      await onSwipe(side);
    } finally {
      setOffset(0);
    }
  }

  function onPointerCancel() {
    start.current = null;
    setLive(false);
    setOffset(0);
  }

  // Depois de arrastar, o toque não vale como clique (não abre a ficha nem marca o círculo).
  function onClickCapture(event: ReactMouseEvent) {
    if (!swiped.current) return;
    swiped.current = false;
    event.preventDefault();
    event.stopPropagation();
  }

  return { offset, live, handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onClickCapture } };
}

function SwipeBackdrop({ side }: { side: SwipeSide | null }) {
  if (side === "complete") {
    return (
      <div aria-hidden="true" className="absolute inset-0 flex items-center gap-2 bg-accent px-5 text-sm font-semibold text-accent-contrast">
        <Icon name="check" />
        Concluir
      </div>
    );
  }
  if (side === "remove") {
    return (
      <div aria-hidden="true" className="absolute inset-0 flex items-center justify-end gap-2 bg-danger px-5 text-sm font-semibold text-white">
        Excluir
        <Icon name="trash" />
      </div>
    );
  }
  return null;
}

/**
 * Embrulha uma linha de tarefa com o gesto de arrastar para o lado. `sides` trava o lado que não vale
 * (ex.: concluída não conclui de novo). `onSwipe` pode ser assíncrono: a linha fica fora até ele terminar.
 * @example <SwipeRow sides={{ complete: true, remove: true }} onSwipe={(side) => …}><CheckRow … /></SwipeRow>
 */
export function SwipeRow({ sides, onSwipe, children }: { sides: SwipeSides; onSwipe: (side: SwipeSide) => Promise<void> | void; children: ReactNode }) {
  const { offset, live, handlers } = useSwipe(sides, onSwipe);
  return (
    <div className="relative overflow-hidden [touch-action:pan-y]" {...handlers}>
      <SwipeBackdrop side={swipeSide(offset, sides)} />
      {/* Fundo só durante o gesto: parada, a linha deixa aparecer o realce de passar o mouse do item. */}
      <div
        style={{ transform: offset ? `translateX(${offset}px)` : undefined }}
        className={`relative ${offset ? "bg-card" : ""} ${live ? "" : "transition-transform duration-200 ease-out"}`}
      >
        {children}
      </div>
    </div>
  );
}
