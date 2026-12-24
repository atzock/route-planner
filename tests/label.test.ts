import { describe, expect, it } from 'vitest';
import { commonPrefix, splitLabel } from '../src/lib/town.ts';

describe('Anzeigenamen', () => {
  it('trennt Name und Zusatz ohne Land', () => {
    expect(splitLabel('München Hauptbahnhof, Munich, BY, Germany')).toEqual({ title: 'München Hauptbahnhof', detail: 'Munich' });
    expect(splitLabel('51.34000, 9.86000').title).toBe('51.34000, 9.86000');
  });
  it('findet den gemeinsamen Tarifnamen', () => {
    expect(commonPrefix(['EnBW mobility+ S', 'EnBW mobility+ M'])).toBe('EnBW mobility+');
    expect(commonPrefix(['EnBW mobility+ S', 'Ionity Power'])).toBe('');
    expect(commonPrefix(['Ionity', 'Ionity Power'])).toBe('');
  });
});
