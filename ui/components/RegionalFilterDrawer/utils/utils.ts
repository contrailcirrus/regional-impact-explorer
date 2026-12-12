import {
  getCountryNameFromIso2,
  getLatestYear,
  isValidYear,
  resolveCountryIdentifier,
} from '../../../utils/country_metadata';
import type { CountryListStatus, CountryOption } from '../../../utils/country_metadata';

/**
 * Returns the year the year dropdown should show: the current selection when
 * the backend still lists it, otherwise the latest listed year, or null when no
 * year is published.
 */
export function reconcileSelectedYear(
  current: number,
  availableYears: readonly number[]
): number | null {
  if (availableYears.includes(current)) return current;
  return getLatestYear(availableYears);
}

/**
 * Parses a raw Material-UI Select change value into a valid four-digit integer
 * calendar year, or returns null when the value is empty, non-numeric, or out
 * of range.
 * @visibleForTesting
 */
export function parseSelectedYear(selectedYear: unknown): number | null {
  if (typeof selectedYear === 'number') {
    return isValidYear(selectedYear) ? selectedYear : null;
  }
  if (typeof selectedYear === 'string' && selectedYear.trim() !== '') {
    const parsed = Number(selectedYear);
    return isValidYear(parsed) ? parsed : null;
  }
  return null;
}

/** Text shown while the country list is being fetched. */
export const COUNTRY_LIST_LOADING_TEXT = 'Loading countries…';

/** Text shown when the country list could not be fetched. */
export const COUNTRY_LIST_ERROR_TEXT = 'Countries unavailable';

/**
 * Returns the placeholder row for an empty picker, keyed on list status.
 * @visibleForTesting
 */
export function emptyCountryListMessage(status: CountryListStatus): string {
  if (status === 'loading') return COUNTRY_LIST_LOADING_TEXT;
  if (status === 'error') return COUNTRY_LIST_ERROR_TEXT;
  return 'No country found';
}

/**
 * Resolves the display name for a selected country ISO or name against
 * available country options.
 * @visibleForTesting
 */
export function resolveSelectedCountryName(
  selectedCountry: string,
  countryList: readonly CountryOption[],
  listStatus: CountryListStatus = 'ready'
): string {
  const selUpper = (selectedCountry || '').trim().toUpperCase();
  const found = countryList.find(
    (c) =>
      resolveCountryIdentifier(c.isoA2, c.name).toUpperCase() === selUpper ||
      c.name.trim().toUpperCase() === selUpper
  );
  if (found) return found.name;
  if (!selUpper) return emptyCountryListMessage(listStatus);
  if (listStatus === 'loading') {
    return COUNTRY_LIST_LOADING_TEXT;
  }
  return getCountryNameFromIso2(selectedCountry) || selectedCountry;
}

/**
 * Filters and alphabetically sorts country options matching a search substring.
 * @visibleForTesting
 */
export function filterCountryOptions(
  countryList: readonly CountryOption[],
  search: string
): CountryOption[] {
  const normalizedSearch = search.trim().toLowerCase();
  const filtered =
    normalizedSearch === ''
      ? [...countryList]
      : countryList.filter(
          (c) =>
            (c.name ?? '').toLowerCase().includes(normalizedSearch) ||
            (c.isoA2 ?? '').toLowerCase().includes(normalizedSearch)
        );
  let isAlreadySorted = true;
  for (let i = 1; i < filtered.length; i++) {
    if (filtered[i - 1].name.localeCompare(filtered[i].name) > 0) {
      isAlreadySorted = false;
      break;
    }
  }
  return isAlreadySorted ? filtered : filtered.sort((a, b) => a.name.localeCompare(b.name));
}
