import { describe, expect, it } from 'vitest';
import type { FirFeature } from '../../../utils/dashboard_geo/dashboard_geo_utils';
import { resolveMapClickSelection } from './utils';

const fir = (firId: string, country: string, areasqkm = 1000): FirFeature => ({
  type: 'Feature',
  properties: { fir_id: firId, fir_to_country_iso2s: country, areasqkm },
  geometry: null,
});
const country = (isoA2: string, name: string): FirFeature => ({
  type: 'Feature',
  properties: { iso_a2: isoA2, name },
  geometry: null,
});

describe('resolveMapClickSelection', () => {
  const edmonton = fir('CZEG_EDMONTON', 'CA');
  const canada = country('CA', 'Canada');

  it('in FIR view, selects the clicked FIR in another country', () => {
    const selection = resolveMapClickSelection('fir', [edmonton], [canada], 'US', 'KZSE_SEATTLE');
    expect(selection).toMatchObject({ kind: 'fir', fir: { firId: 'CZEG_EDMONTON' } });
  });

  it('in country view, selects the clicked country instead', () => {
    expect(resolveMapClickSelection('country', [edmonton], [canada], 'US', 'KZSE_SEATTLE')).toEqual(
      { kind: 'country', country: 'CA' }
    );
  });

  it('in country view, selects a clicked FIR within the current country', () => {
    expect(
      resolveMapClickSelection('country', [edmonton], [canada], 'CA', 'CZWG_WINNIPEG')
    ).toMatchObject({ kind: 'fir', fir: { firId: 'CZEG_EDMONTON' } });
  });

  it('in FIR view, falls back to the country when no FIR was hit', () => {
    expect(resolveMapClickSelection('fir', [], [canada], 'US', null)).toEqual({
      kind: 'country',
      country: 'CA',
    });
  });

  it('selects nothing when nothing new was hit', () => {
    expect(resolveMapClickSelection('fir', [], [canada], 'CA', null)).toEqual({ kind: 'none' });
    expect(resolveMapClickSelection('country', [], [], 'CA', null)).toEqual({ kind: 'none' });
  });
});
