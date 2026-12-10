import { useCallback, useMemo } from 'react';

import { useFilters } from '../useFilters';
import { useViewMode } from '../useViewMode';
import type { PlausibleEventName } from '../../types';

export interface PlausibleEventOptions {
  readonly callback?: (
    result?: { readonly status: number } | { readonly error: unknown } | undefined
  ) => void;
  readonly props?: Record<string, string | number | boolean>;
  readonly revenue?: object;
  readonly interactive?: boolean;
}

type PlausibleEvent = (eventName: PlausibleEventName, options?: PlausibleEventOptions) => void;

declare global {
  interface Window {
    plausible?: PlausibleEvent;
  }
}

export const usePlausible = () => {
  const { filters } = useFilters();
  const { viewMode } = useViewMode();
  const formattedFilters = useMemo(
    () => ({
      country: filters.country,
      year: filters.year,
      gwp: filters.gwp,
      'view-mode': viewMode,
    }),
    [filters.country, filters.gwp, filters.year, viewMode]
  );

  const emitEvent = useCallback(
    (
      eventName: PlausibleEventName,
      props?: PlausibleEventOptions['props'],
      options?: Omit<PlausibleEventOptions, 'props'>
    ) => {
      if (typeof window.plausible !== 'function') {
        throw new Error('Plausible is not available on window');
      }

      window.plausible(eventName, {
        ...options,
        props: {
          ...formattedFilters,
          ...props,
        },
      });
    },
    [formattedFilters]
  );

  return emitEvent;
};
