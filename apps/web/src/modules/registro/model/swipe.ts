// Regras puras do gesto de arrastar a linha para o lado no celular (como no Mail do iPhone e no
// Todoist): para a direita conclui, para a esquerda exclui. A peça de tela fica em ui/swipe-row.tsx.

export type SwipeAxis = "undecided" | "horizontal" | "vertical" | "ignored";
export type SwipeSide = "complete" | "remove";
export type SwipeSides = { complete: boolean; remove: boolean };

// Quanto o dedo anda antes de decidir a direção. Acima da tolerância de 8px do arrastar para reordenar
// (columns-dnd.ts): quando o gesto decide, aquele arrastar já desistiu.
export const SWIPE_LOCK_PX = 10;
// O arrastar para reordenar começa segurando o dedo 220ms. Depois disso o gesto não começa mais.
export const SWIPE_LOCK_MS = 200;
// Toque perto da borda é do sistema (voltar do iPhone e do Android), não da linha.
export const SWIPE_EDGE_PX = 24;
const MIN_COMMIT_PX = 72;
const COMMIT_SHARE = 0.35;

/**
 * Decide para onde o dedo está indo. Horizontal só se ficou bem mais de lado do que de pé e antes de o
 * arrastar para reordenar começar; vertical é rolagem e fica com o navegador.
 * @example swipeAxis(14, 3, 80) // "horizontal"
 */
export function swipeAxis(dx: number, dy: number, elapsedMs: number): SwipeAxis {
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  if (ax < SWIPE_LOCK_PX && ay < SWIPE_LOCK_PX) return "undecided";
  if (ay >= ax) return "vertical";
  if (elapsedMs > SWIPE_LOCK_MS || ax < ay * 1.5) return "ignored";
  return "horizontal";
}

/**
 * O toque começou na faixa da borda da tela, onde o sistema usa o deslizar para voltar.
 * @example startsAtEdge(10, 390) // true
 */
export function startsAtEdge(x: number, viewportWidth: number): boolean {
  return x < SWIPE_EDGE_PX || x > viewportWidth - SWIPE_EDGE_PX;
}

/** Distância a partir da qual soltar a linha faz a ação. Ex.: `swipeThreshold(390)` // 136.5 */
export function swipeThreshold(rowWidth: number): number {
  return Math.max(MIN_COMMIT_PX, rowWidth * COMMIT_SHARE);
}

/**
 * Lado que o deslocamento mostra, se ele está liberado. Direita conclui, esquerda exclui.
 * @example swipeSide(-40, { complete: true, remove: true }) // "remove"
 */
export function swipeSide(dx: number, sides: SwipeSides): SwipeSide | null {
  if (dx > 0 && sides.complete) return "complete";
  if (dx < 0 && sides.remove) return "remove";
  return null;
}

/**
 * Deslocamento que a linha mostra: zero para o lado travado, e nunca além da largura.
 * @example swipeOffset(-500, 390, { complete: true, remove: true }) // -390
 */
export function swipeOffset(dx: number, rowWidth: number, sides: SwipeSides): number {
  if (!swipeSide(dx, sides)) return 0;
  return Math.max(-rowWidth, Math.min(rowWidth, dx));
}

/**
 * O que fazer ao soltar: a ação do lado, se passou do limite; senão nada (a linha volta).
 * @example swipeRelease(200, 390, { complete: true, remove: true }) // "complete"
 */
export function swipeRelease(dx: number, rowWidth: number, sides: SwipeSides): SwipeSide | null {
  if (Math.abs(dx) < swipeThreshold(rowWidth)) return null;
  return swipeSide(dx, sides);
}
