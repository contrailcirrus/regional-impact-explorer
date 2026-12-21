/**
 * @fileoverview Filter state contract (`FilterState`), year and country option
 * reconciliation helpers, and the regional filter toolbar component.
 */

import { Flex, Segmented, Select } from 'antd';
import React, { useCallback, useEffect, useState } from 'react';
import {
  CountryListStatus,
  getFirRecordsForCountry,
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
import type { RegionalFilterProps, RegionalMetricsViewMode } from './RegionalFilterDrawer.types';
import { parseSelectedYear, reconcileSelectedYear } from './utils/utils';
import type { PickerFirOption } from './utils/utils';
import { formatFirDisplayName } from '../../utils/metric_formatters/metric_formatters';
import { useFilters } from '../../hooks/useFilters';
import { useViewMode } from '../../hooks/useViewMode';
import { usePlausible } from '../../hooks/usePlausible/usePlausible';

const RegionalFilterControlsInner: React.FC<RegionalFilterProps> = ({
  onChange,
  selectedFirId,
  onSelectFir,
}) => {
  const { filters } = useFilters();
  const { viewMode, setViewMode } = useViewMode();
  const emitEvent = usePlausible();
  const [countryList, setCountryList] = useState<readonly CountryOption[]>(getAllCountries());
  const [listStatus, setListStatus] = useState<CountryListStatus>(getCountryListStatus);
  const [availableYears, setAvailableYears] = useState<readonly number[]>(() =>
    getAvailableYears()
  );
  // Bumped on every country/FIR cache update so FIR rows are rebuilt.
  const [cacheTick, setCacheTick] = useState(0);

  useEffect(() => {
    let active = true;
    // The year list is fetched by the dashboard before these controls mount;
    // follow the shared cache for later refreshes.
    const unsubscribe = subscribeToCountryCache(() => {
      if (active) {
        setAvailableYears(getAvailableYears());
        setCountryList(getAllCountries());
        setListStatus(getCountryListStatus());
        setCacheTick((prev) => prev + 1);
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
    if (newCountry.trim().toUpperCase() !== filters.country.trim().toUpperCase()) {
      emitEvent('country-filter-select', { country: newCountry, source: 'filter-bar' });
    }
  };

  // FIR records come back sorted by impact (highest first), matching the
  // metrics panel's FIR chips.
  const firsForCountry = useCallback(
    (country: CountryOption): readonly PickerFirOption[] =>
      getFirRecordsForCountry(country.isoA2 || country.name, filters.year, filters.gwp).map(
        (fir) => ({
          firId: fir.firId,
          label: formatFirDisplayName(fir.firName, fir.firIcao),
        })
      ),
    // cacheTick: FIR records arrive after the country list.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filters.year, filters.gwp, cacheTick]
  );

  const handleFirSelect = (country: string, firId: string) => {
    if (country.trim().toUpperCase() !== filters.country.trim().toUpperCase()) {
      emitEvent('country-filter-select', { country, source: 'filter-bar' });
    }
    if (firId.toUpperCase() !== (selectedFirId ?? '').toUpperCase()) {
      emitEvent('fir-select', { 'fir-id': firId, source: 'filter-bar' });
    }
    onSelectFir?.(country, firId);
  };

  const isFirPicker = viewMode === 'fir' && onSelectFir !== undefined;

  const handleYearChange = (selectedYearValue: number) => {
    const selectedYear = parseSelectedYear(selectedYearValue);
    if (selectedYear !== null) {
      onChange({ ...filters, year: selectedYear });
      if (selectedYear !== filters.year) {
        emitEvent('year-filter-select', { year: selectedYear });
      }
    }
  };

  const handleGwpChange = (selectedGwp: GwpHorizon) => {
    if (selectedGwp === 'GWP20' || selectedGwp === 'GWP50' || selectedGwp === 'GWP100') {
      onChange({ ...filters, gwp: selectedGwp });
      if (selectedGwp !== filters.gwp) {
        emitEvent('gwp-filter-select', { gwp: selectedGwp });
      }
    }
  };

  const handleViewModeChange = (nextViewMode: RegionalMetricsViewMode) => {
    setViewMode(nextViewMode);
    if (nextViewMode !== viewMode) {
      emitEvent('metrics-view-mode-select', { 'view-mode': nextViewMode });
    }
  };

  return (
    <Flex align="center" className="regional-filter-controls">
      {/* Country searchable dropdown */}
      <Flex vertical>
        <SearchableCountryPicker
          selectedCountry={filters.country}
          countryList={countryList}
          listStatus={listStatus}
          onSelect={handleCountrySelect}
          onOpen={() => emitEvent('country-picker-open', { source: 'filter-bar' })}
          onSearchCommit={() => emitEvent('country-search-use')}
          firsForCountry={isFirPicker ? firsForCountry : undefined}
          selectedFirId={isFirPicker ? selectedFirId : undefined}
          onSelectFir={isFirPicker ? handleFirSelect : undefined}
        />
      </Flex>

      {/* Year dropdown */}
      <Flex vertical>
        <Select<number>
          value={filters.year}
          onChange={handleYearChange}
          rootClassName="regional-filter-controls__select"
          classNames={{ popup: { root: 'regional-filter-controls__dropdown' } }}
          options={[...availableYears]
            .sort((a, b) => b - a)
            .map((yr) => ({ value: yr, label: yr }))}
        />
      </Flex>

      {/* GWP dropdown */}
      <Flex vertical>
        <Select<GwpHorizon>
          value={filters.gwp}
          onChange={handleGwpChange}
          rootClassName="regional-filter-controls__select"
          classNames={{ popup: { root: 'regional-filter-controls__dropdown' } }}
          options={[
            { value: 'GWP20', label: 'GWP20' },
            { value: 'GWP50', label: 'GWP50' },
            { value: 'GWP100', label: 'GWP100' },
          ]}
        />
      </Flex>

      <Segmented<RegionalMetricsViewMode>
        aria-label="Metrics view"
        className="regional-filter-controls__view-mode"
        value={viewMode}
        onChange={handleViewModeChange}
        options={[
          { value: 'fir', label: 'FIR' },
          { value: 'country', label: 'Country' },
        ]}
      />
    </Flex>
  );
};

/**
 * Renders the filter toolbar and searchable country dropdown for selecting the
 * active country/region, calendar year, and GWP time horizon.
 */
export const RegionalFilterControls = React.memo(RegionalFilterControlsInner);
