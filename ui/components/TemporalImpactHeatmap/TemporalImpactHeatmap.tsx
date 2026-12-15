/**
 * @fileoverview Interactive 24x12 hour-by-month heatmap panel visualizing
 * contrail warming impact, airspace flight distance, and the contrail avoidance
 * opportunity index.
 */

import { Flex, Spin } from 'antd';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getFirRecordsForCountry,
  getIso2FromCountry,
  requireYear,
  subscribeToCountryCache,
} from '../../utils/country_metadata';
import {
  formatTonnesCo2e,
  MONTH_SHORT_NAMES,
  parseNonNegativeInteger,
} from '../../utils/metric_formatters/metric_formatters';
import {
  CONGESTION_DIAGRAM_LABELS,
  CONGESTION_SIGMOID_BAND,
  DEFAULT_CONGESTION_MIDPOINT,
  DEFAULT_IMPACT_PERCENTILE_MIDPOINT,
  formatBadgeFlightText,
  getCongestionColor,
  getImpactColor,
  getOpportunityScoreColor,
  IMPACT_SIGMOID_BAND,
  OPPORTUNITY_PALETTE,
  OR_RD_PALETTE,
} from '../../utils/opportunity_scale/opportunity_scale';
import {
  buildTemporalApiUrl,
  buildTemporalCsvContent,
  buildTemporalCsvFilename,
  cacheTemporalResponse,
  CellHighlightRule,
  computeHasTemporalData,
  computeOpportunityData,
  formatHourOfDay,
  formatTemporalNoDataText,
  getDaysInMonth,
  getOpportunityFootnoteText,
  getTemporalCacheEntry,
  HeatmapCell,
  HoveredCellInfo,
  normalizeTemporalData,
  resolveDisplayTitle,
  resolveHourLabels,
  resolveTargetFir,
  resolveTemporalCsvFilenameOptions,
  resolveTemporalEntityLabel,
  resolveTemporalImpactMatrix,
  TargetFir,
  TemporalDataResponse,
} from '../../utils/temporal_heatmap_model/temporal_heatmap_model';

import './TemporalImpactHeatmap.scss';
import { SigmoidMidpointSlider } from './SigmoidMidpointSlider';
import { HeatmapSvgGrid } from './HeatmapSvgGrid';
import type { TemporalImpactHeatmapProps } from './TemporalImpactHeatmap.types';
import { useFilters } from '../../hooks/useFilters';
import { usePlausible } from '../../hooks/usePlausible/usePlausible';

export type {
  HeatmapCellRectsProps,
  HeatmapColorbarLegendProps,
  HeatmapGridScaleData,
  HeatmapSvgGridProps,
  HeatmapXAxisAndTitleProps,
  HeatmapYAxisProps,
  SigmoidMidpointSliderProps,
  TemporalImpactHeatmapProps,
} from './TemporalImpactHeatmap.types';

const TemporalImpactHeatmapInner: React.FC<TemporalImpactHeatmapProps> = ({
  selectedFirId,
  embedded = false,
  hideTitleFirName = false,
}) => {
  const { filters } = useFilters();
  const emitEvent = usePlausible();
  const [temporalData, setTemporalData] = useState<TemporalDataResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [hoveredCoord, setHoveredCoord] = useState<{
    readonly hourIdx: number;
    readonly monthIdx: number;
  } | null>(null);

  // Sigmoid inflection points, driven by the sliders under the contrail impact
  // and airspace traffic grids. Purely client-side: changing them re-derives
  // the opportunity index from the already-fetched matrices with no refetch.
  const [congestionMidpoint, setCongestionMidpoint] = useState<number>(DEFAULT_CONGESTION_MIDPOINT);
  const [impactMidpoint, setImpactMidpoint] = useState<number>(DEFAULT_IMPACT_PERCENTILE_MIDPOINT);

  const hoverClearRafRef = useRef<number | null>(null);

  const activeGwp = filters.gwp;

  const [cacheVersion, setCacheVersion] = useState(0);
  useEffect(() => {
    return subscribeToCountryCache(() => {
      setCacheVersion((v) => v + 1);
    });
  }, []);

  // Determine the target FIR: matching selectedFirId, or defaulting to #1 FIR
  // for the selected country
  const targetFir = useMemo<TargetFir | null>(() => {
    const firRecords = getFirRecordsForCountry(filters.country, filters.year, activeGwp);
    return resolveTargetFir(selectedFirId, firRecords);
  }, [filters.country, filters.year, activeGwp, selectedFirId, cacheVersion]);
  const analyticsFirId = targetFir?.firId ?? selectedFirId;

  // Fetch real temporal data from backend API
  useEffect(() => {
    // `/temporal` serves one country or FIR. Until either is known (the
    // country list is still loading), keep the loading state.
    if (!filters.country && !targetFir) return;
    const countryIso = filters.country ? getIso2FromCountry(filters.country, filters.year) : '';
    if (!countryIso && !targetFir?.firId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setHoveredCoord(null);
      setTemporalData(null);
      setLoading(false);
      return;
    }
    const url = buildTemporalApiUrl({
      year: filters.year,
      country: countryIso || filters.country,
      targetFir,
    });

    const cached = getTemporalCacheEntry(url);
    if (cached) {
      setHoveredCoord(null);
      setTemporalData(cached);
      setLoading(false);
      return;
    }

    const abortController = new AbortController();
    setHoveredCoord(null);
    setTemporalData(null);
    setLoading(true);

    let usedFallbackUrl: string | null = null;
    const fetchFallback = (): Promise<unknown> => {
      if (!targetFir || !countryIso) return Promise.resolve(null);
      const fallbackUrl = buildTemporalApiUrl({
        year: filters.year,
        country: countryIso || filters.country,
        targetFir: null,
      });
      usedFallbackUrl = fallbackUrl;
      const fallbackCached = getTemporalCacheEntry(fallbackUrl);
      if (fallbackCached) {
        return Promise.resolve(fallbackCached);
      }
      return fetch(fallbackUrl, { signal: abortController.signal }).then((fbRes) =>
        fbRes.ok ? fbRes.json() : null
      );
    };

    void fetch(url, { signal: abortController.signal })
      .then((res) => {
        if (!res.ok) {
          return fetchFallback();
        }
        return res.json();
      })
      .catch((err: unknown) => {
        if (err instanceof Error && err.name === 'AbortError') {
          throw err;
        }
        return fetchFallback();
      })
      .then((raw: unknown) => {
        if (abortController.signal.aborted) {
          return;
        }
        const normalized = normalizeTemporalData(raw);
        if (normalized) {
          cacheTemporalResponse(url, usedFallbackUrl, normalized);
          setTemporalData(normalized);
        } else {
          setTemporalData(null);
        }
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (abortController.signal.aborted || (err instanceof Error && err.name === 'AbortError')) {
          return;
        }
        console.warn('Error fetching temporal metrics:', err);
        setTemporalData(null);
        setLoading(false);
      });

    return () => {
      abortController.abort();
    };
  }, [filters.year, filters.country, targetFir]);

  const monthLabels = useMemo(() => {
    if (temporalData?.months && temporalData.months.length === 12) {
      return temporalData.months.map((mStr) => {
        const mNum = parseNonNegativeInteger(mStr.slice(-2));
        const monthName = mNum === null ? undefined : MONTH_SHORT_NAMES[mNum - 1];
        return monthName ?? mStr;
      });
    }
    return MONTH_SHORT_NAMES;
  }, [temporalData]);

  const hourLabels = useMemo(() => resolveHourLabels(temporalData), [temporalData]);

  // Compute Contrail Avoidance Opportunity Index matrix: (1 - Congestion) *
  // Normalized Impact. Because GWP20/50/100 matrices are positive scalar
  // multiples of energy forcing (EF), the impact percentile ranking - and
  // therefore the index - is invariant to GWP choice.
  const baselineOpportunityData = useMemo(
    () => computeOpportunityData(temporalData, 'GWP50'),
    [temporalData]
  );
  const opportunityData = useMemo(
    () =>
      congestionMidpoint === DEFAULT_CONGESTION_MIDPOINT &&
      impactMidpoint === DEFAULT_IMPACT_PERCENTILE_MIDPOINT
        ? baselineOpportunityData
        : computeOpportunityData(temporalData, 'GWP50', {
            congestionMidpoint,
            impactMidpoint,
            rawCongestionMatrix: baselineOpportunityData.rawCongestionMatrix,
            impactPercentileMatrix: baselineOpportunityData.impactPercentileMatrix,
          }),
    [temporalData, congestionMidpoint, impactMidpoint, baselineOpportunityData]
  );

  const activeImpactMatrix = useMemo(
    () => (temporalData ? resolveTemporalImpactMatrix(temporalData, activeGwp) : undefined),
    [temporalData, activeGwp]
  );

  const daysInMonths = useMemo(() => {
    if (!temporalData) return [];
    const yearNum = requireYear(temporalData.year, 'TemporalImpactHeatmap');
    return Array.from({ length: 12 }, (_, m) => getDaysInMonth(yearNum, m));
  }, [temporalData]);

  const hoveredCell = useMemo<HoveredCellInfo | null>(() => {
    if (
      !hoveredCoord ||
      !temporalData ||
      hoveredCoord.hourIdx < 0 ||
      hoveredCoord.hourIdx >= 24 ||
      hoveredCoord.monthIdx < 0 ||
      hoveredCoord.monthIdx >= 12
    ) {
      return null;
    }
    const { hourIdx, monthIdx } = hoveredCoord;
    const days = daysInMonths[monthIdx] || 30;
    const rawCo2e = activeImpactMatrix?.[hourIdx]?.[monthIdx] || 0;
    const safeCo2e = Number.isFinite(rawCo2e) ? rawCo2e : 0;
    const rawDist = temporalData.totalFlightDistanceKm[hourIdx]?.[monthIdx] || 0;
    const safeDist = Number.isFinite(rawDist) ? rawDist : 0;
    const hourStr = hourLabels[hourIdx] || String(hourIdx).padStart(2, '0');
    const monthStr = monthLabels[monthIdx] || `M${monthIdx + 1}`;
    return {
      month: monthStr,
      hour: formatHourOfDay(hourStr),
      hourIdx,
      monthIdx,
      dailyCo2e: safeCo2e / days,
      dailyFlightDistanceKm: safeDist / days,
      score: opportunityData.matrix[hourIdx]?.[monthIdx] ?? 0,
      congestion: opportunityData.congestionMatrix[hourIdx]?.[monthIdx] ?? 0,
      rawCongestion: opportunityData.rawCongestionMatrix[hourIdx]?.[monthIdx],
      normImpact: opportunityData.normImpactMatrix[hourIdx]?.[monthIdx] ?? 0,
    };
  }, [
    hoveredCoord,
    temporalData,
    activeImpactMatrix,
    opportunityData,
    daysInMonths,
    monthLabels,
    hourLabels,
  ]);

  useEffect(() => {
    return () => {
      if (hoverClearRafRef.current != null && typeof cancelAnimationFrame !== 'undefined') {
        cancelAnimationFrame(hoverClearRafRef.current);
        hoverClearRafRef.current = null;
      }
    };
  }, []);

  const handleCellHover = useCallback((d: HeatmapCell) => {
    if (hoverClearRafRef.current != null && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(hoverClearRafRef.current);
      hoverClearRafRef.current = null;
    }
    setHoveredCoord((prev) =>
      prev && prev.hourIdx === d.hourIdx && prev.monthIdx === d.monthIdx
        ? prev
        : { hourIdx: d.hourIdx, monthIdx: d.monthIdx }
    );
  }, []);

  const handleCellLeave = useCallback(() => {
    const clearHover = () => {
      setHoveredCoord(null);
    };
    if (typeof requestAnimationFrame !== 'undefined') {
      if (hoverClearRafRef.current != null) {
        cancelAnimationFrame(hoverClearRafRef.current);
      }
      hoverClearRafRef.current = requestAnimationFrame(clearHover);
    } else {
      clearHover();
    }
  }, []);

  const impactHighlightRule = useMemo<CellHighlightRule>(
    () => ({
      source: 'impactPercentile',
      comparison: 'above',
      threshold: impactMidpoint,
    }),
    [impactMidpoint]
  );
  const countHighlightRule = useMemo<CellHighlightRule>(
    () => ({
      source: 'rawCongestion',
      comparison: 'below',
      threshold: congestionMidpoint,
    }),
    [congestionMidpoint]
  );

  const displayTitle = useMemo(
    () =>
      resolveDisplayTitle({
        temporalDataName: temporalData?.name,
        isFirData: temporalData?.isFir,
        targetFir,
        country: filters.country,
      }),
    [temporalData?.name, temporalData?.isFir, targetFir, filters.country]
  );
  const firName = useMemo(
    () =>
      resolveTemporalEntityLabel({
        temporalData,
        targetFir,
        selectedFirId,
        country: filters.country,
      }),
    [temporalData, targetFir, selectedFirId, filters.country]
  );

  const hasData = useMemo(
    () => computeHasTemporalData(temporalData, activeGwp),
    [temporalData, activeGwp]
  );

  const opportunityFootnoteText = useMemo(
    () => getOpportunityFootnoteText(congestionMidpoint, impactMidpoint),
    [congestionMidpoint, impactMidpoint]
  );

  const handleExportCsv = useCallback(() => {
    if (!temporalData) return;
    const csvContent = buildTemporalCsvContent({
      temporalData,
      gwp: activeGwp,
      opportunityMatrix: opportunityData.matrix,
    });
    const filename = buildTemporalCsvFilename(
      resolveTemporalCsvFilenameOptions({
        temporalData,
        targetFir,
        selectedFirId,
        fallbackYear: filters.year,
      })
    );
    if (
      typeof Blob === 'undefined' ||
      typeof URL === 'undefined' ||
      typeof document === 'undefined'
    ) {
      return;
    }
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    link.hidden = true;
    document.body?.appendChild(link);
    link.click();
    document.body?.removeChild(link);
    URL.revokeObjectURL(objectUrl);
    const firId = targetFir?.firId ?? selectedFirId;
    emitEvent('temporal-csv-export', {
      country: filters.country,
      year: filters.year,
      ...(firId ? { 'fir-id': firId } : {}),
    });
  }, [
    emitEvent,
    filters.country,
    filters.year,
    temporalData,
    activeGwp,
    opportunityData.matrix,
    targetFir,
    selectedFirId,
  ]);

  return (
    <div className={`temporal-heatmap${embedded ? ' temporal-heatmap--embedded' : ''}`}>
      {/* Header */}
      <Flex
        justify="space-between"
        align="flex-start"
        wrap="wrap"
        className="temporal-heatmap__header"
      >
        <Flex vertical className="temporal-heatmap__heading">
          <div className="temporal-heatmap__title">
            {hideTitleFirName
              ? 'Contrail avoidance opportunity'
              : `${displayTitle}: Contrail avoidance opportunity`}
          </div>
          <div className="temporal-heatmap__description">
            {`When could rerouting flights in ${firName} avoid the most ` +
              'contrail warming? Each square is one hour of the day in one ' +
              'month. The two small charts show the inputs: how much warming ' +
              'contrails caused at that hour (top), and how busy the airspace ' +
              'was (bottom). The large chart combines them. The darkest green ' +
              'squares are hours with a lot of contrail warming and enough ' +
              'spare airspace for controllers to reroute flights, so they are ' +
              'the best places to start.'}
          </div>
          <div className="temporal-heatmap__year-caveat">
            <strong>Year-specific data:</strong> These monthly patterns reflect data for{' '}
            {filters.year}, not long-term monthly averages. Contrail impacts in a given month may
            differ from year to year.
          </div>
        </Flex>

        {/* Hover Info Badge */}
        <div
          className={`temporal-heatmap__hover-info${
            hoveredCell ? ' temporal-heatmap__hover-info--active' : ''
          }`}
        >
          {hoveredCell ? (
            <span className="temporal-heatmap__hover-info-text">
              <strong className="temporal-heatmap__hover-info-label">
                {hoveredCell.month}, {hoveredCell.hour}:
              </strong>{' '}
              <span
                className="temporal-heatmap__hover-opportunity"
                title="0 = poor time to reroute, 1 = best time to reroute"
                style={{ color: getOpportunityScoreColor(hoveredCell.score ?? 0) }}
              >
                Opportunity {(hoveredCell.score ?? 0).toFixed(2)}
              </span>{' '}
              <span className="temporal-heatmap__hover-detail">
                (
                <span
                  title="0 = below your minimum warming, 1 = well above it (higher is better)"
                  className="temporal-heatmap__hover-data"
                  style={{ color: getImpactColor(hoveredCell.normImpact ?? 0) }}
                >
                  warming score {(hoveredCell.normImpact ?? 0).toFixed(2)}
                </span>
                {', '}
                <span
                  title="0 = well under your traffic limit, 1 = at or over it (lower is better)"
                  className="temporal-heatmap__hover-data"
                  style={{ color: getCongestionColor(hoveredCell.congestion ?? 0) }}
                >
                  traffic score {(hoveredCell.congestion ?? 0).toFixed(2)}
                </span>
                )
              </span>
              {' | '}
              {formatTonnesCo2e(
                hoveredCell.dailyCo2e,
                `CO₂e (${activeGwp}) per day from contrails`
              )}{' '}
              |{' '}
              {formatBadgeFlightText(hoveredCell.dailyFlightDistanceKm, hoveredCell.rawCongestion)}
            </span>
          ) : (
            <span className="temporal-heatmap__hover-hint">
              Hover over a square to see its numbers in all three charts
            </span>
          )}
        </div>
      </Flex>

      {/* Loading Overlay */}
      {loading && (
        <div className="temporal-heatmap__overlay temporal-heatmap__overlay--loading">
          <Spin size="large" className="temporal-heatmap__loading-spinner" />
          <div className="temporal-heatmap__loading-label">
            Loading temporal dataset for {filters.country}...
          </div>
        </div>
      )}

      {/* No Data Overlay for years without exported temporal dataset */}
      {!loading && !hasData && (
        <div className="temporal-heatmap__overlay temporal-heatmap__overlay--no-data">
          <div className="temporal-heatmap__no-data-title">
            No Temporal Data Available for {filters.year}
          </div>
          <div className="temporal-heatmap__no-data-message">
            {formatTemporalNoDataText(filters.year)}
          </div>
        </div>
      )}

      {/* 2-column layout: stacked input heatmaps on the left, vertically
         centered Contrail Avoidance Opportunity heatmap on the right */}
      <div className="temporal-heatmap__charts">
        <div className="temporal-heatmap__inputs-column">
          <div className="temporal-heatmap__input-item">
            <HeatmapSvgGrid
              temporalData={temporalData}
              matrix={activeImpactMatrix}
              daysInMonths={daysInMonths}
              monthLabels={monthLabels}
              hourLabels={hourLabels}
              title="Contrail impact"
              unitLabel={`Contrail warming (t CO₂e ${activeGwp} per day)`}
              gradientId="gradient-impact-orrd"
              colorPalette={OR_RD_PALETTE}
              mode="impact"
              impactPercentileMatrix={opportunityData.impactPercentileMatrix}
              highlightRule={impactHighlightRule}
              hoveredCoord={hoveredCoord}
              onCellHover={handleCellHover}
              onCellLeave={handleCellLeave}
              hideAxes
              horizontalColorbar
              gridHeight={216}
            />
          </div>

          <div className="temporal-heatmap__input-item">
            <HeatmapSvgGrid
              temporalData={temporalData}
              matrix={temporalData?.totalFlightDistanceKm}
              activeImpactMatrix={activeImpactMatrix}
              daysInMonths={daysInMonths}
              monthLabels={monthLabels}
              hourLabels={hourLabels}
              title={CONGESTION_DIAGRAM_LABELS.title}
              unitLabel={CONGESTION_DIAGRAM_LABELS.unitLabel}
              gradientId="gradient-count-orrd"
              colorPalette={OR_RD_PALETTE}
              mode="count"
              rawCongestionMatrix={opportunityData.rawCongestionMatrix}
              highlightRule={countHighlightRule}
              hoveredCoord={hoveredCoord}
              onCellHover={handleCellHover}
              onCellLeave={handleCellLeave}
              hideAxes
              horizontalColorbar
              gridHeight={216}
            />
          </div>
        </div>

        <div className="temporal-heatmap__primary-column">
          <HeatmapSvgGrid
            temporalData={temporalData}
            matrix={activeImpactMatrix}
            daysInMonths={daysInMonths}
            monthLabels={monthLabels}
            hourLabels={hourLabels}
            title="Contrail avoidance opportunity"
            unitLabel="Avoidance opportunity (0 = low, 1 = high)"
            gradientId="gradient-opportunity-algae"
            colorPalette={OPPORTUNITY_PALETTE}
            mode="opportunity"
            scoreMatrix={opportunityData.matrix}
            congestionMatrix={opportunityData.congestionMatrix}
            normImpactMatrix={opportunityData.normImpactMatrix}
            rawCongestionMatrix={opportunityData.rawCongestionMatrix}
            impactPercentileMatrix={opportunityData.impactPercentileMatrix}
            hoveredCoord={hoveredCoord}
            onCellHover={handleCellHover}
            onCellLeave={handleCellLeave}
            horizontalColorbar
          />
          <div className="temporal-heatmap__opportunity-sliders">
            <div className="temporal-heatmap__sliders-title">Choose which hours to target</div>
            <div className="temporal-heatmap__sliders-hint">
              Hours outside these limits are hatched out on the small charts and score lower on the
              opportunity chart.
            </div>
            <SigmoidMidpointSlider
              label="Minimum contrail warming (percentile of hours)"
              ariaLabel="Contrail impact percentile sigmoid midpoint"
              midpoint={impactMidpoint}
              direction="higher-is-better"
              band={IMPACT_SIGMOID_BAND}
              onChange={setImpactMidpoint}
              onChangeComplete={(value) =>
                emitEvent('temporal-threshold-change', {
                  threshold: 'impact',
                  value,
                  ...(analyticsFirId ? { 'fir-id': analyticsFirId } : {}),
                })
              }
            />
            <SigmoidMidpointSlider
              label="Maximum airspace traffic (% of busiest hour)"
              ariaLabel="Airspace traffic sigmoid midpoint"
              midpoint={congestionMidpoint}
              direction="lower-is-better"
              band={CONGESTION_SIGMOID_BAND}
              onChange={setCongestionMidpoint}
              onChangeComplete={(value) =>
                emitEvent('temporal-threshold-change', {
                  threshold: 'traffic',
                  value,
                  ...(analyticsFirId ? { 'fir-id': analyticsFirId } : {}),
                })
              }
            />
          </div>
          <div className="temporal-heatmap__export-container">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={loading || !hasData || !temporalData}
              title={'Export contrail impact, airspace traffic, and ' + 'opportunity index as CSV'}
              aria-label="Export CSV"
              className={`temporal-heatmap__export-button${
                loading || !hasData || !temporalData
                  ? ' temporal-heatmap__export-button--disabled'
                  : ''
              }`}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z" />
              </svg>
              <span>Export CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* Informational Footnotes */}
      <div className="temporal-heatmap__footnotes">
        <div className="temporal-heatmap__footnote">{opportunityFootnoteText}</div>
      </div>
    </div>
  );
};

/**
 * Renders side-by-side 2D grid heatmaps, left to right:
 * 1. Contrail impact (OrRd colormap)
 * 2. Airspace traffic (total flight distance, OrRd colormap)
 * 3. Contrail Avoidance Opportunity Index (RdYlGn colormap: green = high, red =
 *    low) showing Local Hour of Day (00:00 to 23:00) vs Month (Jan to Dec) with
 *    cross-matrix hover synchronization.
 */
export const TemporalImpactHeatmap = React.memo(TemporalImpactHeatmapInner);
