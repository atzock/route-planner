import { describe, expect, it } from 'vitest';
import { duration } from '../src/lib/format';

describe('duration', () => {
  it('rundet über die volle Stunde richtig', () => {
    expect(duration(59 * 60 + 40)).toBe('1 h 00 min');
    expect(duration(3 * 3600 + 5 * 60)).toBe('3 h 05 min');
  });
});
