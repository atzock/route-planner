import { describe, expect, it } from 'vitest';
import { locationError } from '../src/lib/location';

describe('locationError', () => {
  it('erklärt auf dem iPhone, wo die Freigabe steckt', () => {
    expect(locationError(1, 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)')).toContain('Safari-Websites');
    expect(locationError(1, 'Mozilla/5.0 (X11; Linux)')).not.toContain('iPhone');
    expect(locationError(3, '')).toContain('zu lange');
  });
});
