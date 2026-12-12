import type { GridAvailability } from '../../../utils/dashboard_geo/dashboard_geo_utils';
import { extractIcaoFromFirId } from '../../../utils/metric_formatters/metric_formatters';
import type { PlaybackMode } from '../MapControlsOverlay.types';

export const TEMPORAL_MODE_OPTIONS = [
  { key: 'all' as const, label: 'Yearly data' },
  { key: 'monthly' as const, label: 'Monthly' },
  { key: 'hourly' as const, label: 'Hourly' },
] as const;

/**
 * Returns `prev` if `availability` still has grids for it, or else the first
 * available fallback mode (`'all'` if nothing else is available).
 */
export function reconcilePlaybackModeWithAvailability(
  prev: PlaybackMode,
  availability: GridAvailability
): PlaybackMode {
  if (prev === 'monthly' && !availability.hasMonthly) {
    return availability.hasTotal ? 'all' : availability.hasHourly ? 'hourly' : 'all';
  }
  if (prev === 'hourly' && !availability.hasHourly) {
    return availability.hasTotal ? 'all' : availability.hasMonthly ? 'monthly' : 'all';
  }
  if (prev === 'all' && !availability.hasTotal) {
    return availability.hasMonthly ? 'monthly' : availability.hasHourly ? 'hourly' : 'all';
  }
  return prev;
}

/**
 * Returns whether the given temporal playback option is disabled based on
 * `availability` (`'monthly'` and `'hourly'` require their respective grids).
 */
export function isTemporalOptionDisabled(
  key: PlaybackMode,
  availability: GridAvailability
): boolean {
  return (
    (key === 'monthly' && !availability.hasMonthly) || (key === 'hourly' && !availability.hasHourly)
  );
}

/**
 * Returns whether `selectedFirId` matches any international FIR identifier in
 * `firIntFirIds` (either by full `FIR_ID` or by 4-letter ICAO prefix).
 *
 * @visibleForTesting
 */
export function isSelectedFirInternational(
  selectedFirId: string | null | undefined,
  firIntFirIds: readonly string[] | null | undefined
): boolean {
  const cleanSelectedFirId = selectedFirId?.trim().toUpperCase() ?? '';
  if (!cleanSelectedFirId || !firIntFirIds || firIntFirIds.length === 0) {
    return false;
  }
  const selectedIcao = extractIcaoFromFirId(cleanSelectedFirId);
  return firIntFirIds.some((id) => {
    const cleanIntId = id.trim().toUpperCase();
    return (
      cleanIntId === cleanSelectedFirId ||
      (selectedIcao !== '' && extractIcaoFromFirId(cleanIntId) === selectedIcao)
    );
  });
}
