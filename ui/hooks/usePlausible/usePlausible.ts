import { useCallback, useContext } from 'react';

import { FilterContext } from '../../context/FilterContext';
import { ViewModeContext } from '../../context/ViewModeContext';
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

const dispatchPlausibleEvent = (
  eventName: PlausibleEventName,
  props?: PlausibleEventOptions['props'],
  options?: Omit<PlausibleEventOptions, 'props'>
) => {
  if (typeof window === 'undefined' || typeof window.plausible !== 'function') {
    console.warn(`Plausible is not available on window; skipped event "${eventName}".`);
    return;
  }

  window.plausible(eventName, {
    ...options,
    ...(props ? { props } : {}),
  });
};

export const usePlausible = () => {
  const filters = useContext(FilterContext)?.filters;
  const country = filters?.country;
  const year = filters?.year;
  const gwp = filters?.gwp;
  const viewMode = useContext(ViewModeContext)?.viewMode;

  const emitEvent = useCallback(
    (
      eventName: PlausibleEventName,
      props?: PlausibleEventOptions['props'],
      options?: Omit<PlausibleEventOptions, 'props'>
    ) => {
      const eventProps = {
        ...(country !== undefined ? { country } : {}),
        ...(year !== undefined ? { year } : {}),
        ...(gwp !== undefined ? { gwp } : {}),
        ...(viewMode !== undefined ? { 'view-mode': viewMode } : {}),
        ...props,
      };
      dispatchPlausibleEvent(
        eventName,
        Object.keys(eventProps).length > 0 ? eventProps : undefined,
        options
      );
    },
    [country, gwp, viewMode, year]
  );

  return emitEvent;
};
