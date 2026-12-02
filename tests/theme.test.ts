import { describe, expect, it } from 'vitest';
import { nextPref } from '../src/scripts/theme';

describe('nextPref', () => {
  it('cycles system -> light -> dark -> system', () => {
    expect(nextPref('system')).toBe('light');
    expect(nextPref('light')).toBe('dark');
    expect(nextPref('dark')).toBe('system');
  });
});
