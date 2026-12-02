import { describe, expect, it } from 'vitest';
import { actionAttrs } from '../src/lib/action-state';

describe('actionAttrs', () => {
  it('idle: abort hidden, everything else enabled', () => {
    const a = actionAttrs('idle');
    expect(a.abort.hidden).toBe(true);
    expect(a.primary).toEqual({ hidden: false, disabled: false, busy: false });
  });
  it('running: primary busy+disabled, abort visible and enabled', () => {
    const a = actionAttrs('running');
    expect(a.primary).toEqual({ hidden: false, disabled: true, busy: true });
    expect(a.abort).toEqual({ hidden: false, disabled: false, busy: false });
    expect(a.reset.disabled).toBe(true);
  });
  it('disabled: everything disabled, abort hidden', () => {
    const a = actionAttrs('disabled');
    expect(a.primary.disabled && a.secondary.disabled && a.reset.disabled).toBe(true);
    expect(a.abort.hidden).toBe(true);
  });
});
