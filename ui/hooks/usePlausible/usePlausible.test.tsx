import { act, renderHook } from '@testing-library/react';
import type { PropsWithChildren } from 'react';

import { FilterProvider } from '../../context/FilterContext';
import { ViewModeProvider } from '../../context/ViewModeContext';
import { useFilters } from '../useFilters';
import { usePlausible } from './usePlausible';
import { useViewMode } from '../useViewMode';

const TestProviders = ({ children }: PropsWithChildren) => (
  <FilterProvider initialYear={2025}>
    <ViewModeProvider>{children}</ViewModeProvider>
  </FilterProvider>
);

describe('usePlausible', () => {
  it('emits events with current dashboard filters and caller properties', () => {
    const plausible = vi.fn();
    window.plausible = plausible;
    const { result } = renderHook(
      () => ({
        filters: useFilters(),
        viewMode: useViewMode(),
        emitEvent: usePlausible(),
      }),
      { wrapper: TestProviders }
    );

    act(() => {
      result.current.filters.setFilters({ country: 'CH', year: 2024, gwp: 'GWP20' });
      result.current.viewMode.setViewMode('country');
    });

    act(() => {
      result.current.emitEvent('temporal-mode-select', { source: 'map' }, { interactive: false });
    });

    expect(plausible).toHaveBeenCalledWith('temporal-mode-select', {
      interactive: false,
      props: {
        country: 'CH',
        year: 2024,
        gwp: 'GWP20',
        'view-mode': 'country',
        source: 'map',
      },
    });
  });

  it('reports when the Plausible client is unavailable', () => {
    delete window.plausible;
    const { result } = renderHook(() => usePlausible(), { wrapper: TestProviders });

    expect(() => result.current('temporal-mode-select')).toThrow(
      'Plausible is not available on window'
    );
  });
});
