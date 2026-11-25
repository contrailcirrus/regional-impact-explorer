/**
 * @fileoverview Filter state contract (`FilterState`), year and country option
 * reconciliation helpers, and the regional filter toolbar component.
 */

import { Box, MenuItem, Select } from '@mui/material';
import type { SelectChangeEvent } from '@mui/material/Select';
import * as React from 'react';
import {
  CountryListStatus,
  CountryOption,
  fetchCountriesFromBackend,
  getAllCountries,
  getAvailableYears,
  getCountryListStatus,
  getCountryNameFromIso2,
  getLatestYear,
  GwpHorizon,
  isValidYear,
  resolveCountryIdentifier,
  subscribeToCountryCache,
} from '../../utils/country_metadata';

import './RegionalFilterDrawer.scss';
import { SearchableCountryPicker } from './SearchableCountryPicker';

/** Active country, year, and GWP horizon filter selections. */
export interface FilterState {
  /**
   * Selected country: its ISO alpha-2 code, or its display name for sentinel
   * territories (see `resolveCountryIdentifier`). Empty while no country is
   * known yet, i.e. until the country list has loaded and a default country
   * was chosen (see `resolveInitialCountry` in `dashboard_geo_utils`).
   */
  readonly country: string;
  readonly year: number;
  readonly gwp?: GwpHorizon;
}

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

/**
 * Text shown while the country list is being fetched.
 * @visibleForTesting
 */
export const COUNTRY_LIST_LOADING_TEXT = 'Loading countries…';
/**
 * Text shown when the country list could not be fetched.
 * @visibleForTesting
 */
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
  // Without a selected country, the label reflects the list status.
  if (!selUpper) return emptyCountryListMessage(listStatus);
  // Names come only from the backend; until it answers, a bare ISO code would
  // flash in the label, so show the loading text instead.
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

/** Props for the `RegionalFilterControls` component. */
export interface RegionalFilterProps {
  readonly filters: FilterState;
  readonly onChange: (newFilters: FilterState) => void;
}

/** Props for `SearchableCountryPicker`. */
export interface SearchableCountryPickerProps {
  readonly selectedCountry: string;
  readonly countryList: readonly CountryOption[];
  readonly listStatus: CountryListStatus;
  readonly onSelect: (countryIso: string) => void;
}

const RegionalFilterControlsInner: React.FC<RegionalFilterProps> = ({ filters, onChange }) => {
  const [countryList, setCountryList] = React.useState<readonly CountryOption[]>(getAllCountries());
  const [listStatus, setListStatus] = React.useState<CountryListStatus>(getCountryListStatus);
  const [availableYears, setAvailableYears] = React.useState<readonly number[]>(() =>
    getAvailableYears()
  );

  React.useEffect(() => {
    let active = true;
    // The year list is fetched by the dashboard before these controls mount;
    // follow the shared cache for later refreshes.
    const unsubscribe = subscribeToCountryCache(() => {
      if (active) {
        setAvailableYears(getAvailableYears());
        setCountryList(getAllCountries());
        setListStatus(getCountryListStatus());
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  React.useEffect(() => {
    const reconciled = reconcileSelectedYear(filters.year, availableYears);
    if (reconciled !== null && reconciled !== filters.year) {
      onChange({ ...filters, year: reconciled });
    }
  }, [availableYears, filters, onChange]);

  React.useEffect(() => {
    if (!filters.year) return;
    let active = true;
    void fetchCountriesFromBackend(filters.year)
      .then((apiList) => {
        if (active && apiList && apiList.length > 0) {
          setCountryList(apiList);
        }
      })
      .catch((err: unknown) => {
        console.warn('Failed to update country list:', err);
      });
    return () => {
      active = false;
    };
  }, [filters.year]);

  const handleCountrySelect = (newCountry: string) => {
    onChange({ ...filters, country: newCountry });
  };

  const handleYearChange = (event: SelectChangeEvent<number>) => {
    const selectedYear = parseSelectedYear(event.target.value);
    if (selectedYear !== null) {
      onChange({ ...filters, year: selectedYear });
    }
  };

  const handleGwpChange = (event: SelectChangeEvent<GwpHorizon>) => {
    const selectedGwp = event.target.value;
    if (selectedGwp === 'GWP20' || selectedGwp === 'GWP50' || selectedGwp === 'GWP100') {
      onChange({ ...filters, gwp: selectedGwp });
    }
  };

  return (
    <Box display="flex" alignItems="center" className="regional-filter-controls">
      {/* Country searchable dropdown */}
      <Box display="flex" flexDirection="column">
        <span className="regional-filter-controls__label">country</span>
        <SearchableCountryPicker
          selectedCountry={filters.country}
          countryList={countryList}
          listStatus={listStatus}
          onSelect={handleCountrySelect}
        />
      </Box>

      {/* Year dropdown */}
      <Box display="flex" flexDirection="column">
        <span className="regional-filter-controls__label">year</span>
        <Select
          variant="outlined"
          value={filters.year}
          onChange={handleYearChange}
          className="regional-filter-controls__select"
        >
          {[...availableYears]
            .sort((a, b) => b - a)
            .map((yr) => (
              <MenuItem key={yr} value={yr}>
                {yr}
              </MenuItem>
            ))}
        </Select>
      </Box>

      {/* GWP dropdown */}
      <Box display="flex" flexDirection="column">
        <span className="regional-filter-controls__label">GWP version</span>
        <Select
          variant="outlined"
          value={filters.gwp ?? 'GWP50'}
          onChange={handleGwpChange}
          className="regional-filter-controls__select"
        >
          <MenuItem value="GWP20">GWP20</MenuItem>
          <MenuItem value="GWP50">GWP50</MenuItem>
          <MenuItem value="GWP100">GWP100</MenuItem>
        </Select>
      </Box>
    </Box>
  );
};

/**
 * Renders the filter toolbar and searchable country dropdown for selecting the
 * active country/region, calendar year, and GWP time horizon.
 */
export const RegionalFilterControls = React.memo(RegionalFilterControlsInner);
