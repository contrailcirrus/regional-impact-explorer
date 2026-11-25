import { Box, CircularProgress, Typography } from '@mui/material';
import * as React from 'react';
import {
  fetchAvailableYearsFromBackend,
  getAvailableYears,
  getYearListStatus,
  resolveCountryIsoFromFeature,
  resolveCountryNameFromFeature,
  resolveCountrySelectionFromFeature,
  subscribeToCountryCache,
  YearListStatus,
} from '../../utils/country_metadata';
import {
  decodeGzipBufferIfNeeded,
  FirFeature,
  InitialCountryResolution,
  MapInstance,
  MapLayerMouseEvent,
  resolveYearGate,
  YEARS_EMPTY_TEXT,
  YEARS_ERROR_TEXT,
  YEARS_LOADING_TEXT,
} from '../../utils/dashboard_geo/dashboard_geo_utils';

import './RegionalDashboard.scss';
import { FilterState, reconcileSelectedYear } from '../RegionalFilterDrawer/RegionalFilterDrawer';
import { RegionalDashboardView } from './RegionalDashboardView';

/**
 * Applies an initial-country `resolution` and snaps the selected year to one
 * the backend lists. The resolution only replaces `pendingCountry`, the
 * initial selection still awaiting the country list, so it never overrides a
 * country the user picked. Returns `prev` itself if nothing changes.
 */
export function reconcileFiltersWithCountryCache(
  prev: FilterState,
  pendingCountry: string | null,
  resolution: InitialCountryResolution | null
): FilterState {
  let next = prev;
  if (resolution !== null && resolution.kind !== 'pending' && prev.country === pendingCountry) {
    const country = resolution.kind === 'resolved' ? resolution.country : '';
    if (country !== prev.country) {
      next = { ...next, country };
    }
  }
  const reconciledYear = reconcileSelectedYear(next.year, getAvailableYears());
  if (reconciledYear !== null && reconciledYear !== next.year) {
    next = { ...next, year: reconciledYear };
  }
  return next;
}

/** MapLibre layers whose features select an FIR of the current country. */
export const CLICKABLE_FIR_LAYER_IDS: readonly string[] = [
  'selected-fir-dom-highlight-fill',
  'selected-fir-int-highlight-fill',
  'selected-firs-dom-fill-click',
  'selected-firs-int-fill-click',
  'selected-firs-dom-outline',
  'selected-firs-int-outline',
];

/**
 * Shows a pointer cursor when the mouse enters `layerId`. Over the country fill
 * layer this happens only if the hovered feature resolves to a country.
 */
export function showPointerCursorOnLayerEnter(
  map: MapInstance,
  layerId: string,
  event: MapLayerMouseEvent
): void {
  const canvas = map.getCanvas();
  if (!canvas) return;
  if (layerId !== 'world-countries-fill') {
    canvas.style.cursor = 'pointer';
    return;
  }
  const feat = event.features?.[0];
  if (resolveCountryIsoFromFeature(feat) || resolveCountryNameFromFeature(feat)) {
    canvas.style.cursor = 'pointer';
  }
}

/** Restores the default map cursor. */
export function clearMapCursor(map: MapInstance): void {
  const canvas = map.getCanvas();
  if (canvas) {
    canvas.style.cursor = '';
  }
}

/**
 * Returns the first country resolved from `features` that differs
 * (case-insensitively) from `currentCountry`, or null if there is none.
 */
export function findNewCountrySelection(
  features: readonly FirFeature[],
  currentCountry: string | null | undefined
): string | null {
  for (const feat of features) {
    const resolvedCountry = resolveCountrySelectionFromFeature(feat);
    if (resolvedCountry && resolvedCountry.toUpperCase() !== (currentCountry || '').toUpperCase()) {
      return resolvedCountry;
    }
  }
  return null;
}

/**
 * Reads the binary response body of `response` and decompresses it when the
 * payload begins with the gzip magic header (`0x1f 0x8b`).
 */
export async function decodeResponseBuffer(response: Response): Promise<ArrayBuffer> {
  return decodeGzipBufferIfNeeded(await response.arrayBuffer());
}

/** Props for `AppErrorBoundary`. */
export interface AppErrorBoundaryProps {
  readonly children: React.ReactNode;
}

/** Internal error state for `AppErrorBoundary`. */
export interface AppErrorBoundaryState {
  readonly hasError: boolean;
  readonly error: Error | null;
}

/**
 * Fetches the available years from `/years` first and renders the dashboard
 * layout only once a year is known, or displays a loading/error status view,
 * so no downstream request is ever issued without a year.
 */
export const RegionalDashboard: React.FC = () => {
  const [yearState, setYearState] = React.useState<{
    readonly status: YearListStatus;
    readonly years: readonly number[];
  }>(() => ({ status: getYearListStatus(), years: getAvailableYears() }));

  const loadYears = React.useCallback(() => {
    // Fire-and-forget: the fetcher never rejects (failures set the year list
    // status to `error`), and the result arrives via subscribeToCountryCache.
    void fetchAvailableYearsFromBackend();
  }, []);

  React.useEffect(() => {
    const unsubscribe = subscribeToCountryCache(() => {
      const status = getYearListStatus();
      const years = getAvailableYears();
      setYearState((prev) =>
        prev.status === status && prev.years === years ? prev : { status, years }
      );
    });
    if (getYearListStatus() !== 'ready') {
      loadYears();
    }
    return unsubscribe;
  }, [loadYears]);

  const gate = resolveYearGate(yearState.status, yearState.years);
  if (gate.kind === 'ready') {
    return <RegionalDashboardView initialYear={gate.initialYear} />;
  }
  const message =
    gate.kind === 'loading'
      ? YEARS_LOADING_TEXT
      : gate.kind === 'error'
        ? YEARS_ERROR_TEXT
        : YEARS_EMPTY_TEXT;
  return (
    <Box
      display="flex"
      flexDirection="column"
      alignItems="center"
      justifyContent="center"
      className="regional-dashboard-gate"
    >
      {gate.kind === 'loading' && (
        <CircularProgress size={28} className="regional-dashboard-gate__spinner" />
      )}
      <Typography className="regional-dashboard-gate__message">{message}</Typography>
      {gate.kind === 'error' && (
        <button type="button" onClick={loadYears}>
          Retry
        </button>
      )}
    </Box>
  );
};

/** Props for `RegionalDashboardView`. */
export interface RegionalDashboardViewProps {
  /** Initially selected year; one of the years returned by `/years`. */
  readonly initialYear: number;
}
