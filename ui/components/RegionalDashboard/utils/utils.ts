import {
  getAvailableYears,
  resolveCountrySelectionFromFeature,
} from '../../../utils/country_metadata';
import {
  decodeGzipBufferIfNeeded,
  selectClickedFirFeature,
  type FirFeature,
  type InitialCountryResolution,
} from '../../../utils/dashboard_geo/dashboard_geo_utils';
import type {
  FilterState,
  RegionalMetricsViewMode,
} from '../../RegionalFilterDrawer/RegionalFilterDrawer.types';
import { reconcileSelectedYear } from '../../RegionalFilterDrawer/utils/utils';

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

/** What a map click selects: a country, a FIR, or nothing. */
export type MapClickSelection =
  | { readonly kind: 'country'; readonly country: string }
  | { readonly kind: 'fir'; readonly fir: NonNullable<ReturnType<typeof selectClickedFirFeature>> }
  | { readonly kind: 'none' };

/**
 * Decides what a map click selects. A click on land usually hits both a
 * country and a FIR. In FIR view the FIR wins, wherever it is; selecting it
 * also selects its managing country. In country view a click on another
 * country selects that country (and so its highest-impact FIR), and a FIR
 * is only selected by clicking one in the current country.
 */
export function resolveMapClickSelection(
  viewMode: RegionalMetricsViewMode,
  firCandidates: readonly FirFeature[],
  countryCandidates: readonly FirFeature[],
  currentCountry: string,
  selectedFirId: string | null
): MapClickSelection {
  const clickedFir = selectClickedFirFeature(firCandidates, selectedFirId);
  if (viewMode === 'fir' && clickedFir) return { kind: 'fir', fir: clickedFir };
  const clickedCountry = findNewCountrySelection(countryCandidates, currentCountry);
  if (clickedCountry) return { kind: 'country', country: clickedCountry };
  return clickedFir ? { kind: 'fir', fir: clickedFir } : { kind: 'none' };
}

/**
 * Reads the binary response body of `response` and decompresses it when the
 * payload begins with the gzip magic header (`0x1f 0x8b`).
 */
export async function decodeResponseBuffer(response: Response): Promise<ArrayBuffer> {
  return decodeGzipBufferIfNeeded(await response.arrayBuffer());
}

/**
 * Left inset, in pixels, that keeps camera fits clear of the metrics column:
 * the column's right edge, or 0 when it is collapsed and the whole map is
 * open. Uses layout offsets rather than the bounding box so a column part way
 * through its slide transform still reports where it will settle.
 */
export function getMetricsColumnCameraInset(
  metricsColumn: Pick<HTMLElement, 'offsetLeft' | 'offsetWidth'>,
  isCollapsed: boolean
): number {
  return isCollapsed ? 0 : metricsColumn.offsetLeft + metricsColumn.offsetWidth;
}
