/**
 * @fileoverview Country, outgoing-flight, and Flight Information Region (FIR)
 * contrail impact metrics panel, FIR chip selector integration, and ranking and
 * time-series modal triggers.
 */

import { Flex, Spin } from 'antd';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CountryData,
  fetchCountryRecordFromBackend,
  fetchCountryTotalFromBackend,
  fetchFirsFromBackend,
  FirManagingCountry,
  FirRecord,
  getCountryMetrics,
  getCountryNameFromIso2,
  getIso2FromCountry,
  getManagingCountriesForFir,
  isCountrySelectionMatch,
  isValidCountryIso2,
  previousAvailableYear,
  resolveCountryIdentifier,
  subscribeToCountryCache,
} from '../../utils/country_metadata';
import { CountryRankingsPopup } from '../CountryRankingsPopup/CountryRankingsPopup';
import {
  FIR_TYPE_INTERNATIONAL,
  formatFirDisplayName,
  formatMwPerSqM,
  formatRankLabel,
  formatTonnesCo2e,
  NOT_AVAILABLE_LABEL,
} from '../../utils/metric_formatters/metric_formatters';
import {
  AboveCountryIcon,
  computeFirIndex,
  ControlledFirsIcon,
  FirChipSelector,
  FirTypeLabelWithModal,
  hasDisplayValue,
  HeroImpactCard,
  MetricValue,
  OutgoingIcon,
  OverflightIcon,
  PopupIcon,
  RadiativeForcingIcon,
  RankClickableBadge,
  resolveSettledLoadingState,
} from '../MetricsPanelWidgets';
import type { FilterState } from '../RegionalFilterDrawer/index';
import { TemporalImpactHeatmap } from '../TemporalImpactHeatmap/TemporalImpactHeatmap';
import { YoYSeriesPopup } from '../YoYSeriesPopup/YoYSeriesPopup';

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

  const firHeadingTitle = activeFir ? formatFirDisplayName(activeFir.firName) : selectedFirId || '';

  return (
    <div className="contrail-metrics-panel">
      {/* Country Heading just above the first tile */}
      <Flex align="center" className="contrail-metrics-panel__heading">
        <span className="contrail-metrics-panel__heading-marker" />
        <div className="contrail-metrics-panel__heading-title">{countryDisplayName}</div>
      </Flex>

      {/* Consolidated Metrics Tile (Above country, All outgoing flights, All
         controlled FIRs) */}
      <div
        className={`contrail-metrics-panel__tile${
          data.controlledFirRecords && data.controlledFirRecords.length > 1 && activeFir
            ? ' contrail-metrics-panel__tile--multiple-firs'
            : ''
        }`}
      >
        <Flex wrap="wrap" className="contrail-metrics-panel__row">
          {/* Column 1: Header and text */}
          <div className="contrail-metrics-panel__description">
            <Flex align="center">
              <AboveCountryIcon />
              <div className="contrail-metrics-panel__description-title">Above country</div>
            </Flex>
            <div className="contrail-metrics-panel__description-copy">
              Total contrail impact happening directly above {countryDisplayName}. Compared to other
              GHGs warming effects from contrails are short lived and hence have more regional
              impact. Explore below how the regional warming could be mitigated.
            </div>
          </div>

          {/* Column 2: Non-optional metrics (HeroImpactCard with optional
             metrics toggle) */}
          <div className="contrail-metrics-panel__hero-column">
            {/* Consolidated Hero Metric: Total contrail impact + Per capita +
               vs National GHG */}
            <HeroImpactCard
              title={`Total contrail impact (${gwpLabel})`}
              isLoading={Boolean(data.isLoading)}
              metrics={data.aboveCountryHero}
              onYoYClick={(e) => {
                openYoYSeries(
                  'co2e_gwp_tonnes',
                  `Total contrail impact (${gwpLabel})`,
                  'Above country',
                  e
                );
              }}
              onAbsoluteRankClick={(e) => {
                openRanking('co2e_gwp_tonnes', `Total contrail impact (${gwpLabel})`, e);
              }}
              onPerCapitaRankClick={(e) => {
                openRanking(
                  'co2e_gwp_tonnes_per_capita',
                  `Contrail impact per capita (${gwpLabel})`,
                  e
                );
              }}
              onNationalGhgRankClick={(e) => {
                openRanking(
                  'co2e_gwp_vs_national_ghg',
                  `vs. national GHG emissions (${gwpLabel})`,
                  e
                );
              }}
              optionalMetrics={
                <>
                  {/* Metric 3: Contrail mean radiative forcing value & rank */}
                  <div className="contrail-metrics-panel__metric">
                    <Flex align="center" className="contrail-metrics-panel__metric-heading">
                      <RadiativeForcingIcon />
                      <span className="contrail-metrics-panel__metric-label">
                        Contrail mean radiative forcing
                      </span>
                    </Flex>
                    <Flex align="baseline" className="contrail-metrics-panel__metric-value">
                      <MetricValue
                        value={data.impactDensity}
                        isLoading={Boolean(data.isLoading)}
                        size="14.5px"
                      />
                    </Flex>
                    {!data.isLoading && hasDisplayValue(data.impactDensityRank) && (
                      <RankClickableBadge
                        text={data.impactDensityRank}
                        rankNum={data.densityRankNum}
                        totalCount={data.totalCountryCount ?? undefined}
                        onClick={(e) => {
                          openRanking('mean_rf_mw_per_sq_m', 'Contrail mean radiative forcing', e);
                        }}
                      />
                    )}
                  </div>

                  {/* Metric 4: Overflight fraction */}
                  <div className="contrail-metrics-panel__metric">
                    <Flex align="center" className="contrail-metrics-panel__metric-heading">
                      <OverflightIcon />
                      <span className="contrail-metrics-panel__metric-label">
                        Contrail impact from overflight
                      </span>
                    </Flex>
                    <Flex align="baseline" className="contrail-metrics-panel__metric-value">
                      <MetricValue
                        value={data.overflightFraction}
                        isLoading={Boolean(data.isLoading)}
                        size="14.5px"
                      />
                    </Flex>
                  </div>
                </>
              }
            />
          </div>
        </Flex>

        {/* Horizontal Divider Line separating national territory vs outgoing
           flights */}
        <div className="contrail-metrics-panel__divider" />

        <Flex wrap="wrap" className="contrail-metrics-panel__row">
          {/* Column 1: Header and text */}
          <div className="contrail-metrics-panel__description">
            <Flex align="center">
              <OutgoingIcon />
              <div className="contrail-metrics-panel__description-title">All outgoing flights</div>
            </Flex>
            <div className="contrail-metrics-panel__description-copy">
              Flight plans needed before departure can incorporate contrail avoidance. Without such
              avoidance plans the global contrail impact from{' '}
              {outgoingExplorerUrl ? (
                <a
                  href={outgoingExplorerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="contrail-metrics-panel__external-link"
                >
                  departing flights
                </a>
              ) : (
                'departing flights'
              )}{' '}
              can be attributed to {countryDisplayName}.
            </div>
          </div>

          {/* Column 2: Non-optional metrics (HeroImpactCard with optional
             metrics toggle) */}
          <div className="contrail-metrics-panel__hero-column">
            {/* Consolidated Hero Metric: Total contrail impact + Per capita +
               vs National GHG */}
            <HeroImpactCard
              title={`Total contrail impact (${gwpLabel})`}
              isLoading={Boolean(data.isLoading)}
              metrics={data.outgoingHero}
              onYoYClick={(e) => {
                openYoYSeries(
                  'outgoing_flight_co2e_gwp_tonnes',
                  `Outgoing flights contrail impact (${gwpLabel})`,
                  'All outgoing flights',
                  e
                );
              }}
              onAbsoluteRankClick={(e) => {
                openRanking(
                  'outgoing_flight_co2e_gwp_tonnes',
                  `Total contrail impact (${gwpLabel})`,
                  e
                );
              }}
              onPerCapitaRankClick={(e) => {
                openRanking(
                  'outgoing_flight_co2e_gwp_tonnes_per_capita',
                  `Outgoing impact per capita (${gwpLabel})`,
                  e
                );
              }}
              onNationalGhgRankClick={(e) => {
                openRanking(
                  'outgoing_flight_co2e_gwp_vs_national_ghg',
                  `Outgoing vs. national GHG emissions (${gwpLabel})`,
                  e
                );
              }}
              optionalMetrics={
                outgoingExplorerUrl ? (
                  <div className="contrail-metrics-panel__metric">
                    <Flex align="center" className="contrail-metrics-panel__metric-heading">
                      <OutgoingIcon />
                      <span className="contrail-metrics-panel__metric-label">
                        Highest impact outgoing flights
                      </span>
                    </Flex>
                    <Flex align="baseline" className="contrail-metrics-panel__metric-value">
                      <a
                        href={outgoingExplorerUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="contrail-metrics-panel__explore-link"
                        onMouseEnter={(e) => (e.currentTarget.style.textDecoration = 'underline')}
                        onMouseLeave={(e) => (e.currentTarget.style.textDecoration = 'none')}
                      >
                        Explore flights
                        <PopupIcon size={11} />
                      </a>
                    </Flex>
                  </div>
                ) : null
              }
            />
          </div>
        </Flex>

        {/* Horizontal Divider Line separating outgoing flights vs controlled
           FIRs */}
        <div className="contrail-metrics-panel__divider" />

        {/* Metric Group 3: Metrics for All Associated FIR Borders */}
        <Flex wrap="wrap" className="contrail-metrics-panel__row">
          {/* Column 1: Header and text */}
          <div className="contrail-metrics-panel__description">
            <Flex align="center">
              <ControlledFirsIcon />
              <div className="contrail-metrics-panel__description-title">All controlled FIRs</div>
            </Flex>
            <div className="contrail-metrics-panel__description-copy">
              The contrail impact within controlled international and domestic Flight Information
              Regions (FIRs) can be addressed via targeted contrail avoidance regulatory
              requirements.
            </div>
          </div>

          {/* Column 2: Non-optional metrics (HeroImpactCard with optional
             metrics toggle) */}
          <div className="contrail-metrics-panel__hero-column">
            {data.isLoading ? (
              <Flex align="center" className="contrail-metrics-panel__loading">
                <Spin size="medium" className="contrail-metrics-panel__loading-spinner" />
                <div className="contrail-metrics-panel__loading-label">Loading FIR metrics...</div>
              </Flex>
            ) : data.controlledFirRecords && data.controlledFirRecords.length > 0 ? (
              <HeroImpactCard
                title={`Total contrail impact (${gwpLabel})`}
                isLoading={Boolean(data.isLoading)}
                metrics={data.firTotalHero}
                onYoYClick={(e) => {
                  openYoYSeries(
                    'fir_total_co2e_gwp_tonnes',
                    `Controlled FIRs contrail impact (${gwpLabel})`,
                    'All controlled FIRs',
                    e
                  );
                }}
                onAbsoluteRankClick={(e) => {
                  openRanking(
                    'fir_total_co2e_gwp_tonnes',
                    `Controlled FIRs contrail impact (${gwpLabel})`,
                    e
                  );
                }}
                onPerCapitaRankClick={(e) => {
                  openRanking(
                    'fir_total_co2e_gwp_tonnes_per_capita',
                    `Controlled FIRs impact per capita (${gwpLabel})`,
                    e
                  );
                }}
                onNationalGhgRankClick={(e) => {
                  openRanking(
                    'fir_total_co2e_gwp_vs_national_ghg',
                    `Controlled FIRs vs. national GHG (${gwpLabel})`,
                    e
                  );
                }}
                optionalMetrics={
                  <>
                    {/* Metric 3: FIRs average mean radiative forcing */}
                    <div className="contrail-metrics-panel__metric">
                      <Flex align="center" className="contrail-metrics-panel__metric-heading">
                        <RadiativeForcingIcon />
                        <span className="contrail-metrics-panel__metric-label">
                          Contrail mean radiative forcing
                        </span>
                      </Flex>
                      <Flex align="baseline" className="contrail-metrics-panel__metric-value">
                        <MetricValue
                          value={data.firDensity}
                          isLoading={Boolean(data.isLoading)}
                          size="14.5px"
                        />
                      </Flex>
                      {!data.isLoading && hasDisplayValue(data.firDensityRank) && (
                        <RankClickableBadge
                          text={data.firDensityRank}
                          rankNum={data.firDensityRankNum}
                          totalCount={data.totalCountryCount ?? undefined}
                          onClick={(e) => {
                            openRanking(
                              'fir_total_mean_rf_mw_per_sq_m',
                              'Controlled FIRs mean radiative forcing',
                              e
                            );
                          }}
                        />
                      )}
                    </div>

                    {/* Domestic & International FIRs impact (shown when the
                       country controls an international FIR or has non-zero
                       international FIR impact) */}
                    {data.hasInternationalFir && (
                      <>
                        <div className="contrail-metrics-panel__metric">
                          <Flex align="center" className="contrail-metrics-panel__metric-heading">
                            <ControlledFirsIcon />
                            <span className="contrail-metrics-panel__metric-label">
                              Domestic FIRs impact ({gwpLabel})
                            </span>
                          </Flex>
                          <Flex align="baseline" className="contrail-metrics-panel__metric-value">
                            <MetricValue
                              value={data.firDomImpact}
                              isLoading={Boolean(data.isLoading)}
                              size="14.5px"
                            />
                          </Flex>
                        </div>

                        <div className="contrail-metrics-panel__metric">
                          <Flex align="center" className="contrail-metrics-panel__metric-heading">
                            <ControlledFirsIcon />
                            <span className="contrail-metrics-panel__metric-label">
                              International FIRs impact ({gwpLabel})
                            </span>
                          </Flex>
                          <Flex align="baseline" className="contrail-metrics-panel__metric-value">
                            <MetricValue
                              value={data.firIntImpact}
                              isLoading={Boolean(data.isLoading)}
                              size="14.5px"
                            />
                          </Flex>
                        </div>
                      </>
                    )}
                  </>
                }
              />
            ) : (
              <Flex align="center" justify="center" className="contrail-metrics-panel__empty-firs">
                No FIRs found for {countryDisplayName}.
              </Flex>
            )}
          </div>
        </Flex>

        {/* FIR Selector Buttons (shown in Tile 1 as part of the "All controlled
           FIRs" section) */}
        {data.controlledFirRecords && data.controlledFirRecords.length > 1 && activeFir && (
          <div className="contrail-metrics-panel__fir-selector">
            <FirChipSelector
              records={data.controlledFirRecords}
              computedFirIdx={computedFirIdx}
              activeFir={activeFir}
              onSelectFir={onSelectFir}
              onSelectIdx={(idx) => {
                setSelectedFirIdx(idx);
              }}
            />
          </div>
        )}
      </div>

      {/* Selected FIR Section: New Tile with Selected FIR Heading */}
      {activeFir ? (
        <>
          {/* Selected FIR Heading Bar */}
          <Flex
            align="center"
            className="contrail-metrics-panel__heading contrail-metrics-panel__heading--fir"
          >
            <span
              className={`contrail-metrics-panel__heading-marker${
                activeFir.type === FIR_TYPE_INTERNATIONAL
                  ? ' contrail-metrics-panel__heading-marker--international'
                  : ''
              }`}
            />
            <div className="contrail-metrics-panel__heading-title">{firHeadingTitle}</div>
          </Flex>

          {/* New Selected FIR Tile */}
          <div className="contrail-metrics-panel__tile">
            {/* Section 1: All Individual FIR Metrics */}
            <Flex wrap="wrap" className="contrail-metrics-panel__row">
              {/* Column 1: FIR Metadata (ICAO, type, controlled by with values
                 to the right of the label) */}
              <div className="contrail-metrics-panel__fir-metadata">
                {/* Field 1: ICAO */}
                <Flex align="center" className="contrail-metrics-panel__fir-field">
                  <span className="contrail-metrics-panel__fir-field-label">ICAO</span>
                  <span className="contrail-metrics-panel__fir-code">{activeFir.firIcao}</span>
                </Flex>

                {/* Field 2: type */}
                <Flex align="center" className="contrail-metrics-panel__fir-field">
                  <span className="contrail-metrics-panel__fir-field-label">type</span>
                  <FirTypeLabelWithModal firType={activeFir.type} />
                </Flex>

                {/* Field 3: Controlled by */}
                {(() => {
                  const managingCountries = getManagingCountriesForFir(activeFir, filters.year);
                  if (managingCountries.length === 0) return null;
                  return (
                    <Flex align="center" wrap="wrap" className="contrail-metrics-panel__fir-field">
                      <span className="contrail-metrics-panel__fir-field-label">Controlled by</span>
                      {managingCountries.map((c: FirManagingCountry) => {
                        const countryKey = resolveCountryIdentifier(c.isoA2, c.name);
                        const isCurrentCountry = isCountrySelectionMatch({
                          isoA2: c.isoA2,
                          name: c.name,
                          selectedCountry: filters.country,
                        });
                        return (
                          <button
                            key={countryKey}
                            type="button"
                            onClick={() => {
                              if (!isCurrentCountry && countryKey && onSelectCountry) {
                                onSelectCountry(countryKey);
                              }
                            }}
                            title={
                              isValidCountryIso2(c.isoA2)
                                ? `Select ${c.name} (${c.isoA2})`
                                : `Select ${c.name}`
                            }
                            className={`contrail-metrics-panel__country-chip${
                              isCurrentCountry
                                ? ' contrail-metrics-panel__country-chip--selected'
                                : ''
                            }${
                              onSelectCountry && !isCurrentCountry
                                ? ' contrail-metrics-panel__country-chip--clickable'
                                : ''
                            }`}
                          >
                            {c.name}
                          </button>
                        );
                      })}
                    </Flex>
                  );
                })()}
              </div>

              {/* Column 2: Total contrail impact + More metrics expandable
                 section */}
              <div className="contrail-metrics-panel__selected-fir-hero">
                <HeroImpactCard
                  title={`Total contrail impact (${gwpLabel})`}
                  variant="fir"
                  metrics={{
                    absoluteValue: formatTonnesCo2e(activeFir.co2eTonnes),
                    absoluteYoY: activeFir.absoluteYoY,
                    absoluteRank:
                      activeFir.co2eRank != null
                        ? formatRankLabel(activeFir.co2eRank, firRankDenominator, 'global FIRs')
                        : NOT_AVAILABLE_LABEL,
                    absoluteRankNum: activeFir.co2eRank ?? undefined,
                    totalCount: firRankDenominator ?? undefined,
                  }}
                  onYoYClick={(e) => {
                    openYoYSeries(
                      'fir_individual_co2e_gwp_tonnes',
                      `FIR contrail impact absolute (${gwpLabel})`,
                      'Selected FIR: ' + formatFirDisplayName(activeFir.firName, activeFir.firIcao),
                      e,
                      { firId: activeFir.firId }
                    );
                  }}
                  onAbsoluteRankClick={(e) => {
                    openRanking(
                      'fir_individual_co2e_gwp_tonnes',
                      `Individual FIRs Contrail Impact (${gwpLabel})`,
                      e,
                      activeFir.firId
                    );
                  }}
                  optionalMetrics={
                    <>
                      {/* Metric 1 (First): Standalone X% of controlled FIRs
                         impact */}
                      <div className="contrail-metrics-panel__selected-fir-metric">
                        <span className="contrail-metrics-panel__selected-fir-label">
                          Contrail impact of controlled FIRs
                        </span>
                        <MetricValue value={activeFir.percentOfFirTotal || '100%'} />
                      </div>

                      {/* Metric 2 (Second): Contrail mean radiative forcing */}
                      <div className="contrail-metrics-panel__selected-fir-metric">
                        <span className="contrail-metrics-panel__selected-fir-label">
                          Contrail mean radiative forcing
                        </span>
                        <div className="contrail-metrics-panel__density-value">
                          <MetricValue value={formatMwPerSqM(activeFir.meanRfMwPerSqM)} />
                        </div>
                        {activeFir.impactDensityRank != null && (
                          <div className="contrail-metrics-panel__density-rank">
                            <RankClickableBadge
                              text={formatRankLabel(
                                activeFir.impactDensityRank,
                                firRankDenominator,
                                'global FIRs'
                              )}
                              rankNum={activeFir.impactDensityRank}
                              totalCount={firRankDenominator ?? undefined}
                              onClick={(e) => {
                                openRanking(
                                  'fir_individual_mean_rf_mw_per_sq_m',
                                  'Individual FIRs Mean Radiative Forcing',
                                  e,
                                  activeFir.firId
                                );
                              }}
                            />
                          </div>
                        )}
                        <span className="contrail-metrics-panel__selected-fir-note">
                          (area:{' '}
                          {activeFir.areaSqKm && activeFir.areaSqKm > 0
                            ? Math.round(activeFir.areaSqKm).toLocaleString() + ' km²'
                            : 'N/A'}
                          )
                        </span>
                      </div>
                    </>
                  }
                />
              </div>
            </Flex>

            {/* Horizontal Divider Line between Section 1 and Section 2 */}
            <div className="contrail-metrics-panel__divider contrail-metrics-panel__divider--selected-fir" />

            {/* Section 2: Temporal Analysis (dropping the FIR name from the
               title) */}
            <TemporalImpactHeatmap
              filters={filters}
              selectedFirId={activeFir.firId}
              embedded={true}
              hideTitleFirName={true}
            />
          </div>
        </>
      ) : null}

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
