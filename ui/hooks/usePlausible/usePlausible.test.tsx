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
  it('emits events without providers and omits unavailable dashboard properties', () => {
    const plausible = vi.fn();
    window.plausible = plausible;
    const { result } = renderHook(() => usePlausible());

    act(() => {
      result.current('available-years-retry');
    });

    expect(plausible).toHaveBeenCalledWith('available-years-retry', {});
  });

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
      result.current.emitEvent(
        'temporal-mode-select',
        { interval: 'hourly', source: 'map' },
        { interactive: false }
      );
    });

    expect(plausible).toHaveBeenCalledWith('temporal-mode-select', {
      interactive: false,
      props: {
        country: 'CH',
        year: 2024,
        gwp: 'GWP20',
        'view-mode': 'country',
        interval: 'hourly',
        source: 'map',
      },
    });
  });

  it('warns and skips events when the Plausible client is unavailable', () => {
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    delete window.plausible;
    const { result } = renderHook(() => usePlausible(), { wrapper: TestProviders });

    expect(() => result.current('temporal-mode-select')).not.toThrow();
    expect(warning).toHaveBeenCalledWith(
      'Plausible is not available on window; skipped event "temporal-mode-select".'
    );
    warning.mockRestore();
  });
});
