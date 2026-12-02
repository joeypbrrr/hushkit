/**
 * FileList controller. Pure DOM wiring around lib/list-order.ts.
 * Keyboard: every item has Move up / Move down / Remove buttons (a drag alternative, WCAG 2.5.7).
 * Pointer: optional drag-to-reorder from the grip. Never reads file contents.
 */
import { formatBytes, pluralize } from '../lib/format';
import { moveItem, moveTo, removeItem } from '../lib/list-order';

export interface FileListItem {
  readonly id: string;
  readonly name: string;
  readonly size: number;
  /** blob: URL for a preview. It is revoked when the item is removed. */
  readonly thumbUrl?: string;
  /** Extra metadata, e.g. "12 pages". */
  readonly extra?: string;
  readonly status?: 'ready' | 'loading' | 'error';
  readonly error?: string;
}

export interface FileListChangeDetail {
  readonly items: readonly FileListItem[];
}

const controllers = new WeakMap<HTMLElement, FileListController>();

export function getFileList(root: HTMLElement | null): FileListController | undefined {
  return root ? controllers.get(root) : undefined;
}

function must<T extends Element>(root: ParentNode, selector: string): T {
  const el = root.querySelector<T>(selector);
  if (!el) throw new Error(`FileList: missing ${selector}`);
  return el;
}

export class FileListController {
  private list: readonly FileListItem[] = [];
  private readonly ul: HTMLUListElement;
  private readonly empty: HTMLElement;
  private readonly count: HTMLElement;
  private readonly live: HTMLElement;
  private readonly template: HTMLTemplateElement;
  private readonly reorderable: boolean;
  private dragId: string | null = null;
  private pendingFocus: { id: string; action: string } | null = null;

  constructor(private readonly root: HTMLElement) {
    this.ul = must<HTMLUListElement>(root, '[data-filelist-items]');
    this.empty = must<HTMLElement>(root, '[data-filelist-empty]');
    this.count = must<HTMLElement>(root, '[data-filelist-count]');
    this.live = must<HTMLElement>(root, '[data-filelist-live]');
    this.template = must<HTMLTemplateElement>(root, 'template[data-filelist-template]');
    this.reorderable = root.dataset['reorderable'] === 'true';

    this.ul.addEventListener('click', (event) => {
      const button = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-action]') : null;
      const li = button?.closest<HTMLElement>('li[data-id]');
      if (!button || !li?.dataset['id'] || button.getAttribute('aria-disabled') === 'true') return;
      const id = li.dataset['id'];
      const action = button.dataset['action'];
      if (action === 'up') this.move(id, -1);
      else if (action === 'down') this.move(id, 1);
      else if (action === 'remove') this.remove(id);
    });
    this.wireDrag();
  }

  get items(): readonly FileListItem[] {
    return this.list;
  }

  add(items: readonly FileListItem[]): void {
    this.list = [...this.list, ...items];
    this.announce(`${pluralize(items.length, 'file')} added. ${pluralize(this.list.length, 'file')} in the list.`);
    this.commit();
  }

  update(id: string, patch: Partial<Omit<FileListItem, 'id'>>): void {
    this.list = this.list.map((item) => (item.id === id ? { ...item, ...patch } : item));
    this.commit();
  }

  move(id: string, delta: number): void {
    const next = moveItem(this.list, id, delta);
    if (next === this.list) return;
    this.list = next;
    const pos = next.findIndex((i) => i.id === id) + 1;
    const name = next[pos - 1]?.name ?? 'File';
    this.announce(`${name} moved to position ${pos} of ${next.length}.`);
    this.pendingFocus = { id, action: delta < 0 ? 'up' : 'down' };
    this.commit();
  }

  remove(id: string): void {
    const item = this.list.find((i) => i.id === id);
    if (!item) return;
    const index = this.list.indexOf(item);
    this.revoke(item);
    this.list = removeItem(this.list, id);
    this.announce(`${item.name} removed. ${pluralize(this.list.length, 'file')} remain.`);
    // Keep keyboard focus in the list: next item's remove button, else previous, else nothing.
    const neighbour = this.list[index] ?? this.list[index - 1];
    this.pendingFocus = neighbour ? { id: neighbour.id, action: 'remove' } : null;
    this.commit();
  }

  clear(): void {
    for (const item of this.list) this.revoke(item);
    this.list = [];
    this.commit();
  }

  private revoke(item: FileListItem): void {
    if (item.thumbUrl?.startsWith('blob:')) URL.revokeObjectURL(item.thumbUrl);
  }

  private announce(text: string): void {
    this.live.textContent = '';
    // Re-set on the next frame so repeated identical messages are still announced.
    requestAnimationFrame(() => {
      this.live.textContent = text;
    });
  }

  private commit(): void {
    this.render();
    this.root.dispatchEvent(
      new CustomEvent<FileListChangeDetail>('filelist:change', { detail: { items: this.list }, bubbles: true }),
    );
  }

  private render(): void {
    const total = this.list.length;
    this.ul.hidden = total === 0;
    this.empty.hidden = total > 0;
    this.count.hidden = total === 0;
    const bytes = this.list.reduce((sum, i) => sum + i.size, 0);
    this.count.textContent = `${pluralize(total, 'file')}, ${formatBytes(bytes)} total`;

    const fragment = document.createDocumentFragment();
    this.list.forEach((item, index) => {
      const li = this.template.content.firstElementChild?.cloneNode(true);
      if (!(li instanceof HTMLElement)) return;
      li.dataset['id'] = item.id;
      li.dataset['status'] = item.status ?? 'ready';
      must<HTMLElement>(li, '[data-name]').textContent = item.name;
      must<HTMLElement>(li, '[data-name]').title = item.name;
      must<HTMLElement>(li, '[data-size]').textContent = formatBytes(item.size);
      must<HTMLElement>(li, '[data-extra]').textContent = item.extra ? ` · ${item.extra}` : '';
      must<HTMLElement>(li, '[data-error]').textContent = item.error ?? '';

      const img = must<HTMLImageElement>(li, '[data-thumb]');
      if (item.thumbUrl) {
        img.src = item.thumbUrl;
        img.hidden = false;
        must<HTMLElement>(li, '[data-thumb-icon]').hidden = true;
      }

      must<HTMLElement>(li, '[data-label-up]').textContent = `Move ${item.name} up`;
      must<HTMLElement>(li, '[data-label-down]').textContent = `Move ${item.name} down`;
      must<HTMLElement>(li, '[data-label-remove]').textContent = `Remove ${item.name}`;

      const up = must<HTMLElement>(li, '[data-action="up"]');
      const down = must<HTMLElement>(li, '[data-action="down"]');
      const grip = must<HTMLElement>(li, '[data-grip]');
      if (!this.reorderable || total < 2) {
        up.hidden = true;
        down.hidden = true;
        grip.hidden = true;
      } else {
        if (index === 0) up.setAttribute('aria-disabled', 'true');
        if (index === total - 1) down.setAttribute('aria-disabled', 'true');
        li.draggable = true;
      }
      fragment.append(li);
    });
    this.ul.replaceChildren(fragment);

    if (this.pendingFocus) {
      const { id, action } = this.pendingFocus;
      this.pendingFocus = null;
      const li = [...this.ul.children].find((el) => el instanceof HTMLElement && el.dataset['id'] === id);
      const usable = (name: string): HTMLElement | undefined => {
        const el = li?.querySelector<HTMLElement>(`[data-action="${name}"]`);
        return el && !el.hidden && el.getAttribute('aria-disabled') !== 'true' ? el : undefined;
      };
      // Prefer the button just used; at a list end fall back to the opposite move button, then Remove.
      const opposite = action === 'up' ? 'down' : action === 'down' ? 'up' : 'remove';
      (usable(action) ?? usable(opposite) ?? usable('remove'))?.focus();
    }
  }

  private wireDrag(): void {
    const rowOf = (target: EventTarget | null) =>
      target instanceof Element ? target.closest<HTMLElement>('li[data-id]') : null;

    this.ul.addEventListener('dragstart', (e) => {
      const li = rowOf(e.target);
      if (!li?.dataset['id'] || !this.reorderable) return;
      this.dragId = li.dataset['id'];
      li.dataset['dragging'] = 'true';
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', this.dragId);
      }
    });
    this.ul.addEventListener('dragover', (e) => {
      if (!this.dragId) return;
      e.preventDefault();
      for (const el of this.ul.querySelectorAll<HTMLElement>('[data-drop-target]')) delete el.dataset['dropTarget'];
      const li = rowOf(e.target);
      if (li && li.dataset['id'] !== this.dragId) li.dataset['dropTarget'] = 'true';
    });
    this.ul.addEventListener('drop', (e) => {
      if (!this.dragId) return;
      e.preventDefault();
      const li = rowOf(e.target);
      const toId = li?.dataset['id'];
      const dragId = this.dragId;
      this.dragId = null;
      if (!toId || toId === dragId) return this.render();
      const toIndex = this.list.findIndex((i) => i.id === toId);
      this.list = moveTo(this.list, dragId, toIndex);
      const pos = this.list.findIndex((i) => i.id === dragId) + 1;
      this.announce(`Moved to position ${pos} of ${this.list.length}.`);
      this.commit();
    });
    this.ul.addEventListener('dragend', () => {
      this.dragId = null;
      this.render();
    });
  }
}

export function initFileLists(): void {
  for (const root of document.querySelectorAll<HTMLElement>('[data-file-list]')) {
    if (!controllers.has(root)) controllers.set(root, new FileListController(root));
  }
}
