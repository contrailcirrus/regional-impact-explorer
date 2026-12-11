import { Flex, Spin } from 'antd';
import React, { useCallback, useEffect, useState } from 'react';
import {
  fetchAvailableYearsFromBackend,
  getAvailableYears,
  getYearListStatus,
  subscribeToCountryCache,
} from '../../utils/country_metadata';
import type { YearListStatus } from '../../utils/country_metadata';
import type { CountryRankingsPopupRequest } from '../CountryRankingsPopup/CountryRankingsPopup';
import type { YoYSeriesPopupRequest } from '../YoYSeriesPopup/YoYSeriesPopup';
import { FilterProvider } from '../../context/FilterContext';
import { ViewModeProvider } from '../../context/ViewModeContext';
import { usePlausible } from '../../hooks/usePlausible/usePlausible';
import {
  resolveYearGate,
  YEARS_EMPTY_TEXT,
  YEARS_ERROR_TEXT,
  YEARS_LOADING_TEXT,
} from '../../utils/dashboard_geo/dashboard_geo_utils';

import './RegionalDashboard.scss';
import { RegionalDashboardView } from './RegionalDashboardView';

/**
 * Fetches the available years from `/years` first and renders the dashboard
 * layout only once a year is known, or displays a loading/error status view,
 * so no downstream request is ever issued without a year.
 */
const RegionalDashboardInner: React.FC<{
  readonly onOpenRankings: (request: CountryRankingsPopupRequest) => void;
  readonly onOpenYoYSeries: (request: YoYSeriesPopupRequest) => void;
}> = ({ onOpenRankings, onOpenYoYSeries }) => {
  const emitEvent = usePlausible();
  const [yearState, setYearState] = useState<{
    readonly status: YearListStatus;
    readonly years: readonly number[];
  }>(() => ({ status: getYearListStatus(), years: getAvailableYears() }));

  const loadYears = useCallback(() => {
    // Fire-and-forget: the fetcher never rejects (failures set the year list
    // status to `error`), and the result arrives via subscribeToCountryCache.
    void fetchAvailableYearsFromBackend();
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToCountryCache(() => {
      const status = getYearListStatus();
      const years = getAvailableYears();
      setYearState((prev) =>
        prev.status === status && prev.years === years ? prev : { status, years }
      );
    });
    if (getYearListStatus() !== 'ready') {
      loadYears();
    }
    return unsubscribe;
  }, [loadYears]);

  const gate = resolveYearGate(yearState.status, yearState.years);

  if (gate.kind === 'ready') {
    return (
      <FilterProvider initialYear={gate.initialYear}>
        <ViewModeProvider>
          <RegionalDashboardView
            initialYear={gate.initialYear}
            onOpenRankings={onOpenRankings}
            onOpenYoYSeries={onOpenYoYSeries}
          />
        </ViewModeProvider>
      </FilterProvider>
    );
  }

  const message =
    gate.kind === 'loading'
      ? YEARS_LOADING_TEXT
      : gate.kind === 'error'
        ? YEARS_ERROR_TEXT
        : YEARS_EMPTY_TEXT;
  return (
    <Flex vertical align="center" justify="center" className="regional-dashboard-gate">
      {gate.kind === 'loading' && (
        <Spin size="large" className="regional-dashboard-gate__spinner" />
      )}
      <div className="regional-dashboard-gate__message">{message}</div>
      {gate.kind === 'error' && (
        <button
          type="button"
          onClick={() => {
            loadYears();
            emitEvent('available-years-retry');
          }}
        >
          Retry
        </button>
      )}
    </Flex>
  );
};

// Popup host state changes should not re-render the dashboard.
export const RegionalDashboard = React.memo(RegionalDashboardInner);
