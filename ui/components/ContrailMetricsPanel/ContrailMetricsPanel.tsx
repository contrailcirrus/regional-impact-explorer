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
import { CountryRankingsPopup } from '../CountryRankingsPopup/CountryRankingsPopup';
import { computeFirIndex, resolveSettledLoadingState } from '../MetricsPanelWidgets';
import type { FilterState } from '../RegionalFilterDrawer/index';
import { YoYSeriesPopup } from '../YoYSeriesPopup/YoYSeriesPopup';
import { ConsolidatedMetricsSection } from './ConsolidatedMetricsSection';
import { SelectedFirSection } from './SelectedFirSection';

import './ContrailMetricsPanel.scss';

/** Props for the ContrailMetricsPanel component. */
export interface ContrailMetricsPanelProps {
  readonly filters: FilterState;
  readonly onSelectCountry?: (countryName: string) => void;
  readonly onSelectFir?: (firId: string | null) => void;
  readonly selectedFirId?: string | null;
}

const ContrailMetricsPanelInner: React.FC<ContrailMetricsPanelProps> = ({
  filters,
  onSelectCountry,
  onSelectFir,
  selectedFirId,
}) => {
  const gwpLabel = filters.gwp || 'GWP50';

  const [data, setData] = useState<CountryData>(() =>
    getCountryMetrics(filters.country, filters.year, gwpLabel)
  );
  const [isFirListLoading, setIsFirListLoading] = useState<boolean>(true);
  const [selectedFirIdx, setSelectedFirIdx] = useState<number>(0);

  const [activeRanking, setActiveRanking] = useState<{
    readonly metricKey: string;
    readonly metricTitle: string;
    readonly selectedFirId?: string | null;
    readonly anchorRect: DOMRect | null;
  } | null>(null);

  /**
   * Opens the global country or FIR rankings popup anchored to
   * `e.currentTarget`. Omitting `firId` opens a country-scoped ranking without
   * highlighting the active FIR.
   */
  const openRanking = useCallback(
    (
      metricKey: string,
      metricTitle: string,
      e: React.MouseEvent<HTMLElement>,
      firId?: string | null
    ) => {
      e.stopPropagation();
      const rect = e.currentTarget.getBoundingClientRect();
      setActiveRanking({
        metricKey,
        metricTitle,
        selectedFirId: firId ?? null,
        anchorRect: rect,
      });
    },
    []
  );

  const closeRanking = useCallback(() => {
    setActiveRanking(null);
  }, []);

  const handleRankingSelectCountry = useCallback(
    (country: string) => {
      if (onSelectCountry) {
        onSelectCountry(country);
      }
    },
    [onSelectCountry]
  );

  const [activeYoYSeries, setActiveYoYSeries] = useState<{
    readonly metricKey: string;
    readonly metricTitle: string;
    readonly categoryTitle: string;
    readonly selectedFirId?: string | null;
    readonly anchorRect: DOMRect | null;
  } | null>(null);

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
      const rect = e.currentTarget.getBoundingClientRect();
      setActiveYoYSeries({
        metricKey,
        metricTitle,
        categoryTitle,
        selectedFirId: options.firId ?? null,
        anchorRect: rect,
      });
    },
    []
  );

  const closeYoYSeries = useCallback(() => {
    setActiveYoYSeries(null);
  }, []);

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
    const currentGwp = filters.gwp || 'GWP50';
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
  const gwpParam = (filters.gwp || 'GWP50').toLowerCase();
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

  return (
    <div className="contrail-metrics-panel">
      {/* Country Heading just above the first tile */}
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
        onSelectFir={onSelectFir}
        onSelectIdx={setSelectedFirIdx}
        openRanking={openRanking}
        openYoYSeries={openYoYSeries}
      />

      <SelectedFirSection
        activeFir={activeFir}
        filters={filters}
        firRankDenominator={firRankDenominator}
        gwpLabel={gwpLabel}
        onSelectCountry={onSelectCountry}
        openRanking={openRanking}
        openYoYSeries={openYoYSeries}
      />

      {/* Global Country & FIR Rankings Popup */}
      {activeRanking && (
        <CountryRankingsPopup
          isOpen={true}
          onClose={closeRanking}
          metricKey={activeRanking.metricKey}
          metricTitle={activeRanking.metricTitle}
          selectedCountry={filters.country}
          selectedFirId={activeRanking.selectedFirId}
          year={filters.year}
          gwp={gwpLabel}
          anchorRect={activeRanking.anchorRect}
          onSelectCountry={handleRankingSelectCountry}
          onSelectFir={onSelectFir}
        />
      )}

      {/* Historical YoY Multi-Year Series Popup */}
      {activeYoYSeries && (
        <YoYSeriesPopup
          isOpen={true}
          onClose={closeYoYSeries}
          metricKey={activeYoYSeries.metricKey}
          metricTitle={activeYoYSeries.metricTitle}
          categoryTitle={activeYoYSeries.categoryTitle}
          selectedCountry={filters.country}
          selectedFirId={activeYoYSeries.selectedFirId}
          year={filters.year}
          gwp={gwpLabel}
          anchorRect={activeYoYSeries.anchorRect}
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
