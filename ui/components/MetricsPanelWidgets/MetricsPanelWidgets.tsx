import * as React from 'react';
import {
  CountryData,
  FirRecord,
  HeroScopeMetrics,
  setBoundedCacheEntry,
} from '../../utils/country_metadata';
import {
  FIR_TYPE_INTERNATIONAL,
  NOT_AVAILABLE_LABEL,
} from '../../utils/metric_formatters/metric_formatters';

import './MetricsPanelWidgets.scss';
export { ModalShell } from './ModalShell';
export { FirTypeLabelWithModal } from './FirTypeLabelWithModal';
export { FirChipSelector } from './FirChipSelector';
export { MetricValue } from './MetricValue';
export { AboveCountryIcon } from './AboveCountryIcon';
export { OutgoingIcon } from './OutgoingIcon';
export { ControlledFirsIcon } from './ControlledFirsIcon';
export { OverflightIcon } from './OverflightIcon';
export { RadiativeForcingIcon } from './RadiativeForcingIcon';
export { PopupIcon } from './PopupIcon';
export { RankClickableBadge } from './RankClickableBadge';
export { HeroImpactCard } from './HeroImpactCard';

/** Text, background, hover, and border colors for a rank badge. */
export interface RankBadgeColors {
  readonly color: string;
  readonly bgColor: string;
  readonly hoverBgColor: string;
  readonly borderColor: string;
}

const NEUTRAL_RANK_BADGE_COLORS: RankBadgeColors = {
  color: '#5f6368',
  bgColor: '#f1f3f4',
  hoverBgColor: '#e8eaed',
  borderColor: '#dadce0',
};

const RED_RANK_BADGE_COLORS: RankBadgeColors = {
  color: '#c5221f', // Red for top 25 high impact; needs no total
  bgColor: '#fce8e6',
  hoverBgColor: '#fad2cf',
  borderColor: '#fad2cf',
};

const GREEN_RANK_BADGE_COLORS: RankBadgeColors = {
  color: '#137333', // Green for bottom 25 low impact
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

/** Props for the shared `ModalShell` popup dialog container. */
export interface ModalShellProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly top: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
  readonly headerContent: React.ReactNode;
  readonly headerControls?: React.ReactNode;
  readonly footer?: React.ReactNode;
  readonly headerPadding?: string;
  readonly closeButtonVariant?: 'filled' | 'transparent';
  readonly closeButtonTitle?: string;
  readonly closeButtonAriaLabel?: string;
  readonly children: React.ReactNode;
}

export function useEscapeToClose(isOpen: boolean, onClose: () => void): void {
  React.useEffect(() => {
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

/**
 * Returns a shared 2D canvas context for measuring text widths, or null in
 * non-DOM environments.
 */
function getTextMeasureContext(): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (!textMeasureCanvas) {
    textMeasureCanvas = document.createElement('canvas');
  }
  return textMeasureCanvas.getContext('2d');
}

/** Measures and caches the pixel width of `text` rendered in `font`. */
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

/** Props for the responsive `FirChipSelector` bar. */
export interface FirChipSelectorProps {
  readonly records: readonly FirRecord[];
  readonly computedFirIdx: number;
  readonly activeFir: FirRecord;
  readonly onSelectFir?: (firId: string | null) => void;
  readonly onSelectIdx: (idx: number) => void;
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

/** Props for `HeroImpactCard`. */
export interface HeroImpactCardProps {
  readonly title: string;
  readonly isLoading?: boolean;
  readonly metrics: HeroScopeMetrics;
  /**
   * Card layout variant: `'country'` renders the compact/expandable National
   * GHG card; `'fir'` renders the bottom `'More metrics'` toggle button.
   */
  readonly variant?: 'country' | 'fir';
  readonly onYoYClick?: (event: React.MouseEvent<HTMLElement>) => void;
  readonly onAbsoluteRankClick?: (event: React.MouseEvent<HTMLElement>) => void;
  readonly onPerCapitaRankClick?: (event: React.MouseEvent<HTMLElement>) => void;
  readonly onNationalGhgRankClick?: (event: React.MouseEvent<HTMLElement>) => void;
  readonly heroIcon?: React.ReactNode;
  readonly optionalMetrics?: React.ReactNode;
}

export interface CollapsedNationalGhgTileProps {
  readonly nationalGhgComparison: string;
  readonly isLoading: boolean;
  readonly onExpand: () => void;
}

export interface FirMoreMetricsSectionProps {
  readonly isExpanded: boolean;
  readonly onToggle: () => void;
  readonly optionalMetrics: React.ReactNode;
}

export interface ExpandedNationalGhgCellProps {
  readonly metrics: HeroScopeMetrics;
  readonly isLoading: boolean;
  readonly onCollapse: () => void;
  readonly onNationalGhgRankClick?: (event: React.MouseEvent<HTMLElement>) => void;
}

export interface ExpandedPerCapitaCellProps {
  readonly metrics: HeroScopeMetrics;
  readonly isLoading: boolean;
  readonly onPerCapitaRankClick?: (event: React.MouseEvent<HTMLElement>) => void;
}

export interface ExpandedCountryMetricsCardProps {
  readonly metrics: HeroScopeMetrics;
  readonly isLoading: boolean;
  readonly onCollapse: () => void;
  readonly onPerCapitaRankClick?: (event: React.MouseEvent<HTMLElement>) => void;
  readonly onNationalGhgRankClick?: (event: React.MouseEvent<HTMLElement>) => void;
  readonly optionalMetrics?: React.ReactNode;
}

/** Minimal FIR record shape required by `computeFirIndex`. */
export declare interface FirIdentifiable {
  readonly firId?: string;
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
