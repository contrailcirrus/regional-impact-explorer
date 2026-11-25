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
  GwpHorizon,
  subscribeToCountryCache,
} from '../../utils/country_metadata';

import './RegionalFilterDrawer.scss';
import { SearchableCountryPicker } from './SearchableCountryPicker';
import type { RegionalFilterProps } from './RegionalFilterDrawer.types';
import { parseSelectedYear, reconcileSelectedYear } from './utils/utils';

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
