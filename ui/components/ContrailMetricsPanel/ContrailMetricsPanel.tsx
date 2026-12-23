/**
 * @fileoverview Country, outgoing-flight, and Flight Information Region (FIR)
 * contrail impact metrics panel, FIR chip selector integration, and ranking and
 * time-series modal triggers.
 */

import { Flex } from 'antd';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CountryData,
  fetchCountryRecordFromBackend,
  fetchCountryTotalFromBackend,
  fetchFirsFromBackend,
  FirRecord,
  getCountryMetrics,
  getCountryNameFromIso2,
  getIso2FromCountry,
  previousAvailableYear,
  subscribeToCountryCache,
} from '../../utils/country_metadata';
import { computeFirIndex, resolveSettledLoadingState } from '../MetricsPanelWidgets';
import { useModal } from '../../hooks/useModal';
import { useFilters } from '../../hooks/useFilters';
import { useViewMode } from '../../hooks/useViewMode';
import { usePlausible } from '../../hooks/usePlausible/usePlausible';
import { ConsolidatedMetricsSection } from './ConsolidatedMetricsSection';
import { SelectedFirSection } from './SelectedFirSection';
import { TemporalImpactHeatmap } from '../TemporalImpactHeatmap/TemporalImpactHeatmap';
import type { MetricDetailsSection } from './MetricDetailsToggle.types';

import { NO_SELECTION_TEXT } from '../../utils/dashboard_geo/dashboard_defaults';
import './ContrailMetricsPanel.scss';

/** Props for the ContrailMetricsPanel component. */
export interface ContrailMetricsPanelProps {
  readonly onSelectCountry?: (countryName: string) => void;
  /** `userInitiated` is false when the panel picks the country's top FIR itself. */
  readonly onSelectFir?: (firId: string | null, userInitiated?: boolean) => void;
  readonly selectedFirId?: string | null;
}

const ContrailMetricsPanelInner: React.FC<ContrailMetricsPanelProps> = ({
  onSelectCountry,
  onSelectFir,
  selectedFirId,
}) => {
  const { filters } = useFilters();
  const { viewMode } = useViewMode();
  const { openRankings, openYoYSeries: openYoYSeriesModal } = useModal();
  const emitEvent = usePlausible();
  const gwpLabel = filters.gwp;

  const handleMetricDetailsToggle = useCallback(
    (section: MetricDetailsSection, expanded: boolean) => {
      emitEvent('metric-details-toggle', { section, expanded });
    },
    [emitEvent]
  );

  const handleOutgoingExplorerClick = useCallback(() => {
    emitEvent('outgoing-explorer-link-click', { destination: 'outgoing-flights-explorer' });
  }, [emitEvent]);

  const handleManualFirSelect = useCallback(
    (firId: string | null) => {
      if (firId && firId.trim().toUpperCase() !== (selectedFirId ?? '').trim().toUpperCase()) {
        onSelectFir?.(firId, true);
        emitEvent('fir-select', { 'fir-id': firId, source: 'metrics-panel' });
        return;
      }
      onSelectFir?.(firId, true);
    },
    [emitEvent, onSelectFir, selectedFirId]
  );

  const handlePanelCountrySelect = useCallback(
    (countryName: string) => {
      onSelectCountry?.(countryName);
      if (countryName.trim().toUpperCase() !== filters.country.trim().toUpperCase()) {
        emitEvent('country-filter-select', { country: countryName, source: 'metrics-panel' });
      }
    },
    [emitEvent, filters.country, onSelectCountry]
  );

  const [data, setData] = useState<CountryData>(() =>
    getCountryMetrics(filters.country, filters.year, gwpLabel)
  );
  const [isFirListLoading, setIsFirListLoading] = useState<boolean>(true);
  const [selectedFirIdx, setSelectedFirIdx] = useState<number>(0);

  /**
   * Requests the app-level country or FIR rankings popup. Omitting `firId`
   * opens a country-scoped ranking without highlighting the active FIR.
   */
  const openRanking = useCallback(
    (
      metricKey: string,
      metricTitle: string,
      e: React.MouseEvent<HTMLElement>,
      firId?: string | null
    ) => {
      e.stopPropagation();
      openRankings({
        metricKey,
        metricTitle,
        selectedCountry: filters.country,
        selectedFirId: firId ?? null,
        year: filters.year,
        gwp: gwpLabel,
        onSelectCountry: (country) => {
          onSelectCountry?.(country);
          if (country.trim().toUpperCase() !== filters.country.trim().toUpperCase()) {
            emitEvent('country-filter-select', { country, source: 'rankings' });
          }
        },
        onSelectFir: onSelectFir
          ? (firId) => {
              onSelectFir(firId, true);
              if (firId.trim().toUpperCase() !== (selectedFirId ?? '').trim().toUpperCase()) {
                emitEvent('fir-select', { 'fir-id': firId, source: 'rankings' });
              }
            }
          : undefined,
        onSearchCommit: () => emitEvent('rankings-search'),
      });
      emitEvent('metric-ranking-open', {
        metric: metricKey,
        entity: firId || metricKey.startsWith('fir_') ? 'fir' : 'country',
      });
    },
    [
      emitEvent,
      filters.country,
      filters.year,
      gwpLabel,
      openRankings,
      onSelectCountry,
      onSelectFir,
      selectedFirId,
    ]
  );

  const openYoYSeries = useCallback(
    (
      metricKey: string,
      metricTitle: string,
      categoryTitle: string,
      e: React.MouseEvent<HTMLElement>,
      options: {
        readonly firId?: string | null;
      } = {}
    ) => {
      e.stopPropagation();
      openYoYSeriesModal({
        metricKey,
        metricTitle,
        categoryTitle,
        selectedCountry: filters.country,
        selectedFirId: options.firId ?? null,
        year: filters.year,
        gwp: gwpLabel,
      });
      emitEvent('metric-yoy-open', {
        metric: metricKey,
        entity: options.firId || metricKey.startsWith('fir_') ? 'fir' : 'country',
      });
    },
    [emitEvent, filters.country, filters.year, gwpLabel, openYoYSeriesModal]
  );

  const computedFirIdx = useMemo(() => {
    return computeFirIndex(data.controlledFirRecords, selectedFirIdx, selectedFirId);
  }, [selectedFirId, selectedFirIdx, data.controlledFirRecords]);

  useEffect(() => {
    if (computedFirIdx !== selectedFirIdx) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelectedFirIdx(computedFirIdx);
    }
  }, [computedFirIdx, selectedFirIdx]);

  const selectedFirIdxRef = useRef(selectedFirIdx);
  useEffect(() => {
    selectedFirIdxRef.current = selectedFirIdx;
  }, [selectedFirIdx]);

  const selectedFirIdRef = useRef(selectedFirId);
  useEffect(() => {
    selectedFirIdRef.current = selectedFirId;
  }, [selectedFirId]);

  useEffect(() => {
    let active = true;
    let isFetchSettled = false;
    const currentIsoOrName = filters.country;
    const currentYear = filters.year;
    const currentGwp = filters.gwp;
    const prevYear = previousAvailableYear(currentYear);

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsFirListLoading(true);
    const newMetrics = getCountryMetrics(currentIsoOrName, currentYear, currentGwp);
    setData(newMetrics);

    const preservedIdx = computeFirIndex(
      newMetrics.controlledFirRecords,
      0,
      selectedFirIdRef.current
    );
    setSelectedFirIdx(preservedIdx);
    selectedFirIdxRef.current = preservedIdx;
    if (onSelectFir) {
      const firs = newMetrics.controlledFirRecords || [];
      const chosen = firs[preservedIdx] || firs[0] || null;
      if (chosen != null) {
        onSelectFir(chosen.firId);
      }
    }

    // The FIR total is derived from the year's /firs list, so the FIR rank
    // denominator stays in its loading state until that list has arrived.
    const firListPromise = fetchFirsFromBackend(currentYear).finally(() => {
      if (active) {
        setIsFirListLoading(false);
      }
    });

    const hasCountry = Boolean(currentIsoOrName);
    const promises: Array<Promise<unknown>> = [
      // The country total is derived from the year's /countries list.
      fetchCountryTotalFromBackend(currentYear),
      firListPromise,
    ];
    if (hasCountry) {
      promises.push(fetchCountryRecordFromBackend(currentIsoOrName, currentYear));
    }
    if (prevYear !== null && hasCountry) {
      promises.push(fetchCountryRecordFromBackend(currentIsoOrName, prevYear));
    }
    if (prevYear !== null) {
      promises.push(fetchFirsFromBackend(prevYear));
    }

    void Promise.allSettled(promises)
      .then(() => {
        if (!active) {
          return;
        }
        isFetchSettled = true;
        setIsFirListLoading(false);
        const refreshed = getCountryMetrics(currentIsoOrName, currentYear, currentGwp);
        setData(resolveSettledLoadingState(refreshed, true));
        if (!onSelectFir) {
          return;
        }
        const firs = refreshed.controlledFirRecords || [];
        const curIdx = computeFirIndex(
          firs,
          selectedFirIdxRef.current ?? 0,
          selectedFirIdRef.current
        );
        const chosen =
          (curIdx >= 0 && curIdx < firs.length ? firs[curIdx] : null) || firs[0] || null;
        if (chosen != null) {
          onSelectFir(chosen.firId);
        }
      })
      .catch((err: unknown) => {
        console.warn('Failed to refresh country metrics:', err);
      });

    const unsubscribe = subscribeToCountryCache(() => {
      if (active) {
        const updated = getCountryMetrics(currentIsoOrName, currentYear, currentGwp);
        setData(resolveSettledLoadingState(updated, isFetchSettled));
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [filters.country, filters.year, filters.gwp]);

  // 0 renders as a loading spinner; null (the /firs list failed to load) drops
  // the "/ N" part instead of showing a made-up total.
  const firRankDenominator: number | null =
    data.isLoading || isFirListLoading ? 0 : data.totalFirCount;

  const selectedYear = filters.year;
  const isoCode = (
    data.isoA2 ||
    getIso2FromCountry(filters.country, selectedYear) ||
    ''
  ).toUpperCase();
  const gwpParam = filters.gwp.toLowerCase();
  const outgoingExplorerUrl = useMemo(() => {
    if (!isoCode) return '';
    const explorerUrl = new URL('https://explore.contrails.org/explorer');
    explorerUrl.search = new URLSearchParams({
      time_start: `${selectedYear}-01`,
      time_end: `${selectedYear}-12`,
      departure_country_iso: isoCode,
      gwp: gwpParam,
    }).toString();
    return explorerUrl.toString();
  }, [isoCode, selectedYear, gwpParam]);

  const activeFir: FirRecord | null =
    data.controlledFirRecords && data.controlledFirRecords.length > 0
      ? data.controlledFirRecords[computedFirIdx] || data.controlledFirRecords[0]
      : null;

  const countryDisplayName =
    getCountryNameFromIso2(filters.country, filters.year) || data.name || filters.country;

  if (!filters.country) {
    return (
      <div className="contrail-metrics-panel">
        <div className="contrail-metrics-panel__tile contrail-metrics-panel__no-selection">
          <div className="contrail-metrics-panel__heading-title">{NO_SELECTION_TEXT}</div>
          <p>
            Click a country or FIR on the map, or search for one above, to see its contrail impact
            and traffic.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="contrail-metrics-panel">
      {viewMode === 'country' ? (
        <>
          <Flex align="center" className="contrail-metrics-panel__heading">
            <span className="contrail-metrics-panel__heading-marker" />
            <div className="contrail-metrics-panel__heading-title">{countryDisplayName}</div>
          </Flex>

          <ConsolidatedMetricsSection
            data={data}
            countryDisplayName={countryDisplayName}
            gwpLabel={gwpLabel}
            outgoingExplorerUrl={outgoingExplorerUrl}
            activeFir={activeFir}
            computedFirIdx={computedFirIdx}
            onSelectFir={handleManualFirSelect}
            onSelectIdx={setSelectedFirIdx}
            onMetricDetailsToggle={handleMetricDetailsToggle}
            onOutgoingExplorerClick={handleOutgoingExplorerClick}
            openRanking={openRanking}
            openYoYSeries={openYoYSeries}
          />

          {/* Hour-by-month charts for the airspace above the country */}
          <div className="contrail-metrics-panel__tile contrail-metrics-panel__tile--temporal">
            <TemporalImpactHeatmap scope="country" embedded={true} hideTitleFirName={true} />
          </div>
        </>
      ) : (
        <SelectedFirSection
          activeFir={activeFir}
          controlledFirRecords={data.controlledFirRecords}
          computedFirIdx={computedFirIdx}
          firRankDenominator={firRankDenominator}
          gwpLabel={gwpLabel}
          countryDisplayName={countryDisplayName}
          isLoading={Boolean(data.isLoading) || isFirListLoading}
          onSelectFir={handleManualFirSelect}
          onSelectIdx={setSelectedFirIdx}
          onSelectCountry={handlePanelCountrySelect}
          openRanking={openRanking}
          openYoYSeries={openYoYSeries}
        />
      )}
    </div>
  );
};

/**
 * Subscribes to the country and FIR data cache, resolves current and
 * prior-year metrics for the selected GWP horizon, and renders the regional
 * impact cards, temporal heatmaps, and ranking/time-series popups.
 */
export const ContrailMetricsPanel = React.memo(ContrailMetricsPanelInner);
