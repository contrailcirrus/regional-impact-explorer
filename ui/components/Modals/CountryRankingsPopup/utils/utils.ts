import {
  getTotalCountryCount,
  getTotalFirCount,
  isCountrySelectionMatch,
  RankingItem,
} from '../../../../utils/country_metadata';
import { NOT_AVAILABLE_LABEL } from '../../../../utils/metric_formatters/metric_formatters';

/**
 * Returns the popup subtitle, naming the entity count only when it is known.
 */
export function formatRankingSubtitle(total: number | null, noun: string): string {
  return total === null
    ? `Full global ranking of ${noun}`
    : `Full global ranking of ${total} ${noun}`;
}

/** Scroll and item geometry inputs for `calculateTargetScroll`. */
export interface TargetScrollOptions {
  readonly itemTop: number;
  readonly itemHeight: number;
  readonly containerHeight: number;
}

/**
 * Calculates the centered target scroll position for an item within a
 * container.
 */
export function calculateTargetScroll({
  itemTop,
  itemHeight,
  containerHeight,
}: TargetScrollOptions): number {
  return Math.max(0, itemTop - containerHeight / 2 + itemHeight / 2);
}

/**
 * Filters ranking items against a search query across country names, FIR
 * codes/names, and ISO codes.
 */
export function filterRankingItems(
  items: readonly RankingItem[],
  query: string
): readonly RankingItem[] {
  if (!query.trim()) return items;
  const q = query.toLowerCase().trim();
  return items.filter(
    (item) =>
      (item.name ?? '').toLowerCase().includes(q) ||
      (item.firId && item.firId.toLowerCase().includes(q)) ||
      (item.firIcao && item.firIcao.toLowerCase().includes(q)) ||
      (item.firName && item.firName.toLowerCase().includes(q)) ||
      (item.countryName && item.countryName.toLowerCase().includes(q)) ||
      (item.countries &&
        item.countries.some(
          (country) =>
            (country.name ?? '').toLowerCase().includes(q) ||
            (country.isoA2 ?? '').toLowerCase().includes(q)
        )) ||
      (item.isoA2 ?? '').toLowerCase().includes(q) ||
      (item.rank != null && String(item.rank).includes(q))
  );
}

/**
 * Counts the ranked items, i.e. the denominator of "#rank / total". Items
 * without a value (e.g. per-area metrics for an entity without area) are
 * listed but unranked, so they must not stretch the bottom-25 colour band.
 */
export function countRankedItems(items: readonly RankingItem[]): number {
  return items.filter((item) => item.rank != null).length;
}

/**
 * Resolves the total ranked entity count for both the popup header subtitle and
 * per-row rank badge color thresholds. When `items` is loaded, only ranked
 * items (`rank != null`) are counted; otherwise falls back to the cached total
 * FIR or country count for `year` (or `null` while loading).
 */
export function resolveRankingTotalCount(
  items: readonly RankingItem[] | null | undefined,
  isFirRanking: boolean,
  year: number
): number | null {
  if (items != null) {
    return countRankedItems(items);
  }
  return isFirRanking ? getTotalFirCount(year) : getTotalCountryCount(year);
}

/**
 * Renders a rank badge: `#rank`, or N/A for an unranked item.
 */
export function formatRankBadgeLabel(rank: number | null | undefined): string {
  return rank != null && Number.isFinite(rank) ? `#${rank}` : NOT_AVAILABLE_LABEL;
}

/** Options for matching a ranking row against the active country or FIR selection. */
export interface IsRankingItemSelectedOptions {
  readonly item: RankingItem;
  readonly isFirRanking: boolean;
  readonly selectedCountry?: string;
  readonly selectedFirId?: string | null;
}

/**
 * Determines whether a ranking row matches the currently selected country or
 * FIR sector.
 */
export function isRankingItemSelected({
  item,
  isFirRanking,
  selectedCountry,
  selectedFirId,
}: IsRankingItemSelectedOptions): boolean {
  if (isFirRanking) {
    if (selectedFirId && item.firId) {
      return item.firId.trim().toUpperCase() === selectedFirId.trim().toUpperCase();
    }
    return (
      (item.countries?.some((country) =>
        isCountrySelectionMatch({
          isoA2: country.isoA2,
          name: country.name,
          selectedCountry,
        })
      ) ??
        false) ||
      isCountrySelectionMatch({
        isoA2: item.isoA2,
        name: item.countryName,
        selectedCountry,
      })
    );
  }
  return isCountrySelectionMatch({
    isoA2: item.isoA2,
    name: item.name,
    selectedCountry,
  });
}
