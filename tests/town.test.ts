import { describe, expect, it } from 'vitest';
import { splitAddress } from '../src/lib/town';

describe('splitAddress', () => {
  it('trennt Ort und Straße', () => {
    expect(splitAddress('Am Wiesenweg 11, 97262 Hausen b. Würzburg')).toEqual({ town: 'Hausen b. Würzburg', street: 'Am Wiesenweg 11' });
  });
  it('behält die Adresse, wenn der Ort fehlt', () => {
    expect(splitAddress('Weg 1, ').town).toBe('Weg 1, ');
  });
});
