import { useEffect } from 'react';
import { CountryData, FirRecord, setBoundedCacheEntry } from '../../../utils/country_metadata';
import {
  FIR_TYPE_INTERNATIONAL,
  NOT_AVAILABLE_LABEL,
} from '../../../utils/metric_formatters/metric_formatters';
import type { FirIdentifiable, RankBadgeColors } from '../MetricsPanelWidgets.types';

const NEUTRAL_RANK_BADGE_COLORS: RankBadgeColors = {
  color: '#969696',
  bgColor: '#1d1d38',
  hoverBgColor: '#272e43',
  borderColor: 'rgba(255, 255, 255, 0.3)',
};

const RED_RANK_BADGE_COLORS: RankBadgeColors = {
  color: '#c5221f',
  bgColor: '#fce8e6',
  hoverBgColor: '#fad2cf',
  borderColor: '#fad2cf',
};

const GREEN_RANK_BADGE_COLORS: RankBadgeColors = {
  color: '#137333',
  bgColor: '#e6f4ea',
  hoverBgColor: '#ceead6',
  borderColor: '#ceead6',
};

/**
 * Calculates UI color styling for ranking badges based on position and total
 * item count.
 *
 * Ranks 1-25 are red regardless of the total. The bottom-25 green band needs
 * a known positive total; without one (still loading, or the list failed to
 * load) every other rank is neutral grey, so no roster size is assumed.
 */
export function getRankBadgeColors(
  rankNum: number | null | undefined,
  totalCount?: number | null
): RankBadgeColors {
  if (rankNum == null || !Number.isFinite(rankNum) || rankNum < 1) {
    return NEUTRAL_RANK_BADGE_COLORS;
  }
  if (rankNum <= 25) {
    return RED_RANK_BADGE_COLORS;
  }
  if (totalCount == null || !Number.isFinite(totalCount) || totalCount <= 0) {
    return NEUTRAL_RANK_BADGE_COLORS;
  }
  if (rankNum >= Math.max(26, totalCount - 25 + 1)) {
    return GREEN_RANK_BADGE_COLORS;
  }
  return NEUTRAL_RANK_BADGE_COLORS;
}

export function useEscapeToClose(isOpen: boolean, onClose: () => void): void {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);
}

let textMeasureCanvas: HTMLCanvasElement | null = null;
const TEXT_WIDTH_CACHE = new Map<string, number>();

function getTextMeasureContext(): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (!textMeasureCanvas) {
    textMeasureCanvas = document.createElement('canvas');
  }
  return textMeasureCanvas.getContext('2d');
}

function measureTextWidth(text: string, font: string): number {
  const cacheKey = `${font}::${text}`;
  const cached = TEXT_WIDTH_CACHE.get(cacheKey);
  if (cached !== undefined) {
    return cached;
  }
  const ctx = getTextMeasureContext();
  const width = ctx ? ((ctx.font = font), ctx.measureText(text).width) : text.length * 7.5;
  setBoundedCacheEntry(TEXT_WIDTH_CACHE, cacheKey, width, 500);
  return width;
}

/**
 * Drops the cached measurement canvas and memoized text widths so each test
 * measures against the `document` it installs.
 * @visibleForTesting
 */
export function resetTextMeasureCacheForTesting(): void {
  textMeasureCanvas = null;
  TEXT_WIDTH_CACHE.clear();
}

/**
 * Computes the pixel width of a FIR selector chip based on its label text.
 * @visibleForTesting
 */
export function computeChipWidth(fir: FirRecord, index: number): number {
  const percentStr = fir.percentOfFirTotal ? ` (${fir.percentOfFirTotal})` : '';
  const displayName = `#${index + 1} ${fir.firName || fir.firIcao}` + percentStr;
  const textWidth = measureTextWidth(
    displayName,
    '600 12px Roboto, "Helvetica Neue", Arial, sans-serif'
  );
  return Math.ceil(textWidth * 1.05 + 38);
}

/**
 * Computes the pixel width of the FIR overflow dropdown button.
 * @visibleForTesting
 */
export function computeDropdownWidth(overflowCount: number, selectedLabel?: string): number {
  const label = selectedLabel || `(${overflowCount} more FIRs)`;
  const textWidth = measureTextWidth(label, '600 12px Roboto, "Helvetica Neue", Arial, sans-serif');
  return Math.ceil(textWidth * 1.05 + 66);
}

/**
 * Returns the hover modal explanation text for a FIR type ('domestic' vs
 * 'international').
 *
 * @visibleForTesting
 */
export function getFirTypeDescription(firType: string | undefined | null): string {
  return (firType ?? '').toLowerCase() === FIR_TYPE_INTERNATIONAL
    ? 'FIR over international waters.'
    : 'FIR over the country.';
}

/**
 * Splits a formatted rank string whose denominator is 0 (e.g.,
 * "#12 / 0 global FIRs" or "#5 / 0 countries") into its prefix ("#12 / ")
 * and suffix (" global FIRs") so RankClickableBadge can render an inline
 * CircularProgress spinner in place of the 0 denominator while metadata is
 * loading.
 * @visibleForTesting
 */
export function parseRankWithZeroDenominator(
  displayText: string
): { readonly prefix: string; readonly suffix: string } | null {
  const match = displayText.match(/^(#?\d+\s*\/\s*)0(\b.*)$/);
  if (!match) {
    return null;
  }
  return {
    prefix: match[1],
    suffix: match[2],
  };
}

/**
 * Returns true when `value` is a non-empty string other than
 * `NOT_AVAILABLE_LABEL`.
 */
export function hasDisplayValue(value: string | undefined): value is string {
  return Boolean(value && value !== NOT_AVAILABLE_LABEL);
}

/**
 * Resolves the active FIR array index from `selectedFirId` (case-insensitive)
 * or falls back to `selectedFirIdx` clamped to `[0, records.length - 1]`.
 * @visibleForTesting
 */
export function computeFirIndex(
  records: readonly FirIdentifiable[] | undefined | null,
  selectedFirIdx: number,
  selectedFirId?: string | null
): number {
  if (!records || records.length === 0) {
    return 0;
  }
  const safeSelectedIdx =
    selectedFirIdx >= 0 && selectedFirIdx < records.length ? selectedFirIdx : 0;

  if (selectedFirId) {
    const selId = String(selectedFirId || '')
      .trim()
      .toUpperCase();
    const idxById = records.findIndex(
      (r) =>
        String(r?.firId || '')
          .trim()
          .toUpperCase() === selId
    );
    if (idxById !== -1) {
      return idxById;
    }
  }

  return safeSelectedIdx;
}

/**
 * Clears `isLoading` once initial backend fetches have settled, preventing
 * infinite loading spinners or regression to the loading state on unrelated
 * cache notifications when a country record does not exist.
 * @visibleForTesting
 */
export function resolveSettledLoadingState(raw: CountryData, fetchSettled: boolean): CountryData {
  if (!fetchSettled || !raw.isLoading) return raw;
  return {
    ...raw,
    isLoading: false,
  };
}

/**
 * Splits a formatted value into its number and unit, so the number can be drawn
 * large and the unit small: `'10.3 Mt CO₂e'` gives `['10.3', 'Mt CO₂e']`. A
 * percentage keeps its `%` with the number. A value that does not start with a
 * number (`'N/A'`) is returned whole as the number.
 * @visibleForTesting
 */
export function splitCalloutValue(value: string): readonly [string, string] {
  const match = /^([+-]?[\d.,]+%?)\s*(.*)$/.exec(value.trim());
  if (!match) return [value.trim(), ''];
  return [match[1] ?? '', match[2] ?? ''];
}
