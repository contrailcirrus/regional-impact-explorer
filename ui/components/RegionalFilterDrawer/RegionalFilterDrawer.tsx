/**
 * @fileoverview Filter state contract (`FilterState`), year and country option
 * reconciliation helpers, and the regional filter toolbar component.
 */

import { Select } from 'antd';
import { Box } from '@mui/material';
import React, { useEffect, useState } from 'react';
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
  const [countryList, setCountryList] = useState<readonly CountryOption[]>(getAllCountries());
  const [listStatus, setListStatus] = useState<CountryListStatus>(getCountryListStatus);
  const [availableYears, setAvailableYears] = useState<readonly number[]>(() =>
    getAvailableYears()
  );

  useEffect(() => {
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

  useEffect(() => {
    const reconciled = reconcileSelectedYear(filters.year, availableYears);
    if (reconciled !== null && reconciled !== filters.year) {
      onChange({ ...filters, year: reconciled });
    }
  }, [availableYears, filters, onChange]);

  useEffect(() => {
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

  const handleYearChange = (selectedYearValue: number) => {
    const selectedYear = parseSelectedYear(selectedYearValue);
    if (selectedYear !== null) {
      onChange({ ...filters, year: selectedYear });
    }
  };

  const handleGwpChange = (selectedGwp: GwpHorizon) => {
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
        <Select<number>
          size="large"
          value={filters.year}
          onChange={handleYearChange}
          className="regional-filter-controls__select"
          options={[...availableYears]
            .sort((a, b) => b - a)
            .map((yr) => ({ value: yr, label: yr }))}
        />
      </Box>

      {/* GWP dropdown */}
      <Box display="flex" flexDirection="column">
        <span className="regional-filter-controls__label">GWP version</span>
        <Select<GwpHorizon>
          size="large"
          value={filters.gwp ?? 'GWP50'}
          onChange={handleGwpChange}
          className="regional-filter-controls__select"
          options={[
            { value: 'GWP20', label: 'GWP20' },
            { value: 'GWP50', label: 'GWP50' },
            { value: 'GWP100', label: 'GWP100' },
          ]}
        />
      </Box>
    </Box>
  );
};

/**
 * Renders the filter toolbar and searchable country dropdown for selecting the
 * active country/region, calendar year, and GWP time horizon.
 */
export const RegionalFilterControls = React.memo(RegionalFilterControlsInner);
