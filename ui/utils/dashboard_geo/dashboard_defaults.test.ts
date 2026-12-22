import { describe, expect, it } from 'vitest';
import { isDefaultSelectionCameraKey } from './dashboard_defaults';

describe('isDefaultSelectionCameraKey', () => {
  it('matches the default country, its FIRs and FIR Paris', () => {
    expect(isDefaultSelectionCameraKey('FR:COUNTRY')).toBe(true);
    expect(isDefaultSelectionCameraKey('FR:FIR')).toBe(true);
    expect(isDefaultSelectionCameraKey('FR:FIR:LFFF_PARIS')).toBe(true);
    expect(isDefaultSelectionCameraKey('fr:FIR:lfff_paris')).toBe(true);
  });

  it('does not match another FIR or country', () => {
    expect(isDefaultSelectionCameraKey('FR:FIR:LFMM_MARSEILLE')).toBe(false);
    expect(isDefaultSelectionCameraKey('DE:FIR')).toBe(false);
    expect(isDefaultSelectionCameraKey(':FIR:KZAK')).toBe(false);
  });
});
