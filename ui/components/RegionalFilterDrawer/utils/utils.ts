import {
  getCountryNameFromIso2,
  getLatestYear,
  isValidYear,
  resolveCountryIdentifier,
} from '../../../utils/country_metadata';
import { NO_SELECTION_TEXT } from '../../../utils/dashboard_geo/dashboard_defaults';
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
  if (!selUpper)
    return listStatus === 'ready' ? NO_SELECTION_TEXT : emptyCountryListMessage(listStatus);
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

/** A FIR listed under its controlling country in the picker. */
export interface PickerFirOption {
  readonly firId: string;
  readonly label: string;
}

/** One row of the picker menu: a country, or a FIR nested under one. */
export type PickerRow =
  | { readonly kind: 'country'; readonly country: CountryOption }
  | {
      readonly kind: 'fir';
      readonly country: CountryOption;
      readonly fir: PickerFirOption;
    };

/**
 * Builds the picker rows for `search`. Without `firsForCountry` this is the
 * plain country list. With it, each country is followed by its FIRs: a country
 * whose name matches keeps all its FIRs, otherwise only the FIRs whose label
 * matches are kept, under their country.
 * @visibleForTesting
 */
export function buildPickerRows(
  countryList: readonly CountryOption[],
  search: string,
  firsForCountry?: (country: CountryOption) => readonly PickerFirOption[]
): PickerRow[] {
  if (!firsForCountry) {
    return filterCountryOptions(countryList, search).map((country) => ({
      kind: 'country',
      country,
    }));
  }
  const normalizedSearch = search.trim().toLowerCase();
  const matchingCountries = new Set(filterCountryOptions(countryList, search));
  const rows: PickerRow[] = [];
  for (const country of filterCountryOptions(countryList, '')) {
    const countryMatches = matchingCountries.has(country);
    const firs = firsForCountry(country).filter(
      (fir) =>
        countryMatches ||
        fir.label.toLowerCase().includes(normalizedSearch) ||
        fir.firId.toLowerCase().includes(normalizedSearch)
    );
    if (!countryMatches && firs.length === 0) continue;
    rows.push({ kind: 'country', country });
    for (const fir of firs) {
      rows.push({ kind: 'fir', country, fir });
    }
  }
  return rows;
}
