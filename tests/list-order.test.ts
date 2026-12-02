import { describe, expect, it } from 'vitest';
import { moveItem, moveTo, removeItem } from '../src/lib/list-order';

const list = [{ id: 'a' }, { id: 'b' }, { id: 'c' }] as const;
const ids = (l: readonly { id: string }[]) => l.map((i) => i.id).join('');

describe('list order', () => {
  it('moves up and down, clamped at the ends', () => {
    expect(ids(moveItem(list, 'b', -1))).toBe('bac');
    expect(ids(moveItem(list, 'b', 1))).toBe('acb');
    expect(moveItem(list, 'a', -1)).toBe(list);
    expect(moveItem(list, 'c', 1)).toBe(list);
  });
  it('ignores unknown ids', () => {
    expect(moveItem(list, 'z', 1)).toBe(list);
  });
  it('moves to an index and removes', () => {
    expect(ids(moveTo(list, 'a', 2))).toBe('bca');
    expect(ids(removeItem(list, 'b'))).toBe('ac');
  });
});
