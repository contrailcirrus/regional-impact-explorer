import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';

import { FilterContext } from '../../context/FilterContext';
import { TemporalImpactHeatmap } from './TemporalImpactHeatmap';

const renderWithFilters = (ui: ReactNode) =>
  render(
    <FilterContext.Provider
      value={{ filters: { country: 'CH', year: 2025, gwp: 'GWP50' }, setFilters: vi.fn() }}
    >
      {ui}
    </FilterContext.Provider>
  );

describe('TemporalImpactHeatmap', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    // Never resolves: these tests only look at the request and the copy.
    fetchMock = vi.fn(() => new Promise(() => {}));
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('requests the country matrix and ignores the selected FIR in country scope', () => {
    renderWithFilters(<TemporalImpactHeatmap scope="country" selectedFirId="LSAS" />);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const url = String(fetchMock.mock.calls[0]?.[0]);
    expect(url).toContain('iso=CH');
    expect(url).not.toContain('fir_id');
    expect(screen.getByText(/Country-wide view:/)).toBeInTheDocument();
  });

  it('requests the selected FIR matrix in the default FIR scope', () => {
    renderWithFilters(<TemporalImpactHeatmap selectedFirId="LSAS" />);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const url = String(fetchMock.mock.calls[0]?.[0]);
    expect(url).toContain('fir_id=LSAS');
    expect(screen.queryByText(/Country-wide view:/)).not.toBeInTheDocument();
  });
});
