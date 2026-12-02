/** Pure reorder/remove helpers for FileList (keyboard + drag share these). */
export interface Identified {
  readonly id: string;
}

/** Moves item `id` by `delta` positions (clamped). Returns the same array reference if nothing moves. */
export function moveItem<T extends Identified>(items: readonly T[], id: string, delta: number): readonly T[] {
  const from = items.findIndex((i) => i.id === id);
  if (from === -1) return items;
  const to = Math.min(items.length - 1, Math.max(0, from + delta));
  if (to === from) return items;
  const next = [...items];
  const [moved] = next.splice(from, 1);
  if (moved === undefined) return items;
  next.splice(to, 0, moved);
  return next;
}

/** Moves `id` so it ends up at index `toIndex` (used by drag-and-drop). */
export function moveTo<T extends Identified>(items: readonly T[], id: string, toIndex: number): readonly T[] {
  const from = items.findIndex((i) => i.id === id);
  return from === -1 ? items : moveItem(items, id, toIndex - from);
}

export function removeItem<T extends Identified>(items: readonly T[], id: string): readonly T[] {
  return items.filter((i) => i.id !== id);
}
