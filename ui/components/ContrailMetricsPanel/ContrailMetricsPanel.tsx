/**
 * @fileoverview Country, outgoing-flight, and Flight Information Region (FIR)
 * contrail impact metrics panel, FIR chip selector integration, and ranking and
 * time-series modal triggers.
 */

import { Box, CircularProgress, Typography } from '@mui/material';
import * as React from 'react';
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
} from '../MetricsPanelWidgets/MetricsPanelWidgets';
import { FilterState } from '../RegionalFilterDrawer/RegionalFilterDrawer';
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

  const [data, setData] = React.useState<CountryData>(() =>
    getCountryMetrics(filters.country, filters.year, gwpLabel)
  );
  const [isFirListLoading, setIsFirListLoading] = React.useState<boolean>(true);
  const [selectedFirIdx, setSelectedFirIdx] = React.useState<number>(0);

  const [activeRanking, setActiveRanking] = React.useState<{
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
  const openRanking = React.useCallback(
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

  const closeRanking = React.useCallback(() => {
    setActiveRanking(null);
  }, []);

  const handleRankingSelectCountry = React.useCallback(
    (country: string) => {
      if (onSelectCountry) {
        onSelectCountry(country);
      }
    },
    [onSelectCountry]
  );

  const [activeYoYSeries, setActiveYoYSeries] = React.useState<{
    readonly metricKey: string;
    readonly metricTitle: string;
    readonly categoryTitle: string;
    readonly selectedFirId?: string | null;
    readonly anchorRect: DOMRect | null;
  } | null>(null);

  const openYoYSeries = React.useCallback(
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

  const closeYoYSeries = React.useCallback(() => {
    setActiveYoYSeries(null);
  }, []);

  const computedFirIdx = React.useMemo(() => {
    return computeFirIndex(data.controlledFirRecords, selectedFirIdx, selectedFirId);
  }, [selectedFirId, selectedFirIdx, data.controlledFirRecords]);

  React.useEffect(() => {
    if (computedFirIdx !== selectedFirIdx) {
      setSelectedFirIdx(computedFirIdx);
    }
  }, [computedFirIdx, selectedFirIdx]);

  const selectedFirIdxRef = React.useRef(selectedFirIdx);
  React.useEffect(() => {
    selectedFirIdxRef.current = selectedFirIdx;
  }, [selectedFirIdx]);

  const selectedFirIdRef = React.useRef(selectedFirId);
  React.useEffect(() => {
    selectedFirIdRef.current = selectedFirId;
  }, [selectedFirId]);

  React.useEffect(() => {
    let active = true;
    let isFetchSettled = false;
    const currentIsoOrName = filters.country;
    const currentYear = filters.year;
    const currentGwp = filters.gwp || 'GWP50';
    const prevYear = previousAvailableYear(currentYear);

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
  const outgoingExplorerUrl = React.useMemo(() => {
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
    <Box className="contrail-metrics-panel">
      {/* Country Heading just above the first tile */}
      <Box display="flex" alignItems="center" className="contrail-metrics-panel__heading">
        <span className="contrail-metrics-panel__heading-marker" />
        <Typography className="contrail-metrics-panel__heading-title">
          {countryDisplayName}
        </Typography>
      </Box>

      {/* Consolidated Metrics Tile (Above country, All outgoing flights, All
         controlled FIRs) */}
      <Box
        className={`contrail-metrics-panel__tile${
          data.controlledFirRecords && data.controlledFirRecords.length > 1 && activeFir
            ? ' contrail-metrics-panel__tile--multiple-firs'
            : ''
        }`}
      >
        <Box display="flex" flexWrap="wrap" className="contrail-metrics-panel__row">
          {/* Column 1: Header and text */}
          <Box className="contrail-metrics-panel__description">
            <Box display="flex" alignItems="center">
              <AboveCountryIcon />
              <Typography className="contrail-metrics-panel__description-title">
                Above country
              </Typography>
            </Box>
            <Typography className="contrail-metrics-panel__description-copy">
              Total contrail impact happening directly above {countryDisplayName}. Compared to other
              GHGs warming effects from contrails are short lived and hence have more regional
              impact. Explore below how the regional warming could be mitigated.
            </Typography>
          </Box>

          {/* Column 2: Non-optional metrics (HeroImpactCard with optional
             metrics toggle) */}
          <Box className="contrail-metrics-panel__hero-column">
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
                  <Box className="contrail-metrics-panel__metric">
                    <Box
                      display="flex"
                      alignItems="center"
                      className="contrail-metrics-panel__metric-heading"
                    >
                      <RadiativeForcingIcon />
                      <span className="contrail-metrics-panel__metric-label">
                        Contrail mean radiative forcing
                      </span>
                    </Box>
                    <Box
                      display="flex"
                      alignItems="baseline"
                      className="contrail-metrics-panel__metric-value"
                    >
                      <MetricValue
                        value={data.impactDensity}
                        isLoading={Boolean(data.isLoading)}
                        size="14.5px"
                      />
                    </Box>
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
                  </Box>

                  {/* Metric 4: Overflight fraction */}
                  <Box className="contrail-metrics-panel__metric">
                    <Box
                      display="flex"
                      alignItems="center"
                      className="contrail-metrics-panel__metric-heading"
                    >
                      <OverflightIcon />
                      <span className="contrail-metrics-panel__metric-label">
                        Contrail impact from overflight
                      </span>
                    </Box>
                    <Box
                      display="flex"
                      alignItems="baseline"
                      className="contrail-metrics-panel__metric-value"
                    >
                      <MetricValue
                        value={data.overflightFraction}
                        isLoading={Boolean(data.isLoading)}
                        size="14.5px"
                      />
                    </Box>
                  </Box>
                </>
              }
            />
          </Box>
        </Box>

        {/* Horizontal Divider Line separating national territory vs outgoing
           flights */}
        <Box className="contrail-metrics-panel__divider" />

        <Box display="flex" flexWrap="wrap" className="contrail-metrics-panel__row">
          {/* Column 1: Header and text */}
          <Box className="contrail-metrics-panel__description">
            <Box display="flex" alignItems="center">
              <OutgoingIcon />
              <Typography className="contrail-metrics-panel__description-title">
                All outgoing flights
              </Typography>
            </Box>
            <Typography className="contrail-metrics-panel__description-copy">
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
            </Typography>
          </Box>

          {/* Column 2: Non-optional metrics (HeroImpactCard with optional
             metrics toggle) */}
          <Box className="contrail-metrics-panel__hero-column">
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
                  <Box className="contrail-metrics-panel__metric">
                    <Box
                      display="flex"
                      alignItems="center"
                      className="contrail-metrics-panel__metric-heading"
                    >
                      <OutgoingIcon />
                      <span className="contrail-metrics-panel__metric-label">
                        Highest impact outgoing flights
                      </span>
                    </Box>
                    <Box
                      display="flex"
                      alignItems="baseline"
                      className="contrail-metrics-panel__metric-value"
                    >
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
                    </Box>
                  </Box>
                ) : null
              }
            />
          </Box>
        </Box>

        {/* Horizontal Divider Line separating outgoing flights vs controlled
           FIRs */}
        <Box className="contrail-metrics-panel__divider" />

        {/* Metric Group 3: Metrics for All Associated FIR Borders */}
        <Box display="flex" flexWrap="wrap" className="contrail-metrics-panel__row">
          {/* Column 1: Header and text */}
          <Box className="contrail-metrics-panel__description">
            <Box display="flex" alignItems="center">
              <ControlledFirsIcon />
              <Typography className="contrail-metrics-panel__description-title">
                All controlled FIRs
              </Typography>
            </Box>
            <Typography className="contrail-metrics-panel__description-copy">
              The contrail impact within controlled international and domestic Flight Information
              Regions (FIRs) can be addressed via targeted contrail avoidance regulatory
              requirements.
            </Typography>
          </Box>

          {/* Column 2: Non-optional metrics (HeroImpactCard with optional
             metrics toggle) */}
          <Box className="contrail-metrics-panel__hero-column">
            {data.isLoading ? (
              <Box display="flex" alignItems="center" className="contrail-metrics-panel__loading">
                <CircularProgress size={20} className="contrail-metrics-panel__loading-spinner" />
                <Typography className="contrail-metrics-panel__loading-label">
                  Loading FIR metrics...
                </Typography>
              </Box>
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
                    <Box className="contrail-metrics-panel__metric">
                      <Box
                        display="flex"
                        alignItems="center"
                        className="contrail-metrics-panel__metric-heading"
                      >
                        <RadiativeForcingIcon />
                        <span className="contrail-metrics-panel__metric-label">
                          Contrail mean radiative forcing
                        </span>
                      </Box>
                      <Box
                        display="flex"
                        alignItems="baseline"
                        className="contrail-metrics-panel__metric-value"
                      >
                        <MetricValue
                          value={data.firDensity}
                          isLoading={Boolean(data.isLoading)}
                          size="14.5px"
                        />
                      </Box>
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
                    </Box>

                    {/* Domestic & International FIRs impact (shown when the
                       country controls an international FIR or has non-zero
                       international FIR impact) */}
                    {data.hasInternationalFir && (
                      <>
                        <Box className="contrail-metrics-panel__metric">
                          <Box
                            display="flex"
                            alignItems="center"
                            className="contrail-metrics-panel__metric-heading"
                          >
                            <ControlledFirsIcon />
                            <span className="contrail-metrics-panel__metric-label">
                              Domestic FIRs impact ({gwpLabel})
                            </span>
                          </Box>
                          <Box
                            display="flex"
                            alignItems="baseline"
                            className="contrail-metrics-panel__metric-value"
                          >
                            <MetricValue
                              value={data.firDomImpact}
                              isLoading={Boolean(data.isLoading)}
                              size="14.5px"
                            />
                          </Box>
                        </Box>

                        <Box className="contrail-metrics-panel__metric">
                          <Box
                            display="flex"
                            alignItems="center"
                            className="contrail-metrics-panel__metric-heading"
                          >
                            <ControlledFirsIcon />
                            <span className="contrail-metrics-panel__metric-label">
                              International FIRs impact ({gwpLabel})
                            </span>
                          </Box>
                          <Box
                            display="flex"
                            alignItems="baseline"
                            className="contrail-metrics-panel__metric-value"
                          >
                            <MetricValue
                              value={data.firIntImpact}
                              isLoading={Boolean(data.isLoading)}
                              size="14.5px"
                            />
                          </Box>
                        </Box>
                      </>
                    )}
                  </>
                }
              />
            ) : (
              <Box
                display="flex"
                alignItems="center"
                justifyContent="center"
                className="contrail-metrics-panel__empty-firs"
              >
                No FIRs found for {countryDisplayName}.
              </Box>
            )}
          </Box>
        </Box>

        {/* FIR Selector Buttons (shown in Tile 1 as part of the "All controlled
           FIRs" section) */}
        {data.controlledFirRecords && data.controlledFirRecords.length > 1 && activeFir && (
          <Box className="contrail-metrics-panel__fir-selector">
            <FirChipSelector
              records={data.controlledFirRecords}
              computedFirIdx={computedFirIdx}
              activeFir={activeFir}
              onSelectFir={onSelectFir}
              onSelectIdx={(idx) => {
                setSelectedFirIdx(idx);
              }}
            />
          </Box>
        )}
      </Box>

      {/* Selected FIR Section: New Tile with Selected FIR Heading */}
      {activeFir ? (
        <>
          {/* Selected FIR Heading Bar */}
          <Box
            display="flex"
            alignItems="center"
            className="contrail-metrics-panel__heading contrail-metrics-panel__heading--fir"
          >
            <span className="contrail-metrics-panel__heading-marker" />
            <Typography className="contrail-metrics-panel__heading-title">
              {firHeadingTitle}
            </Typography>
          </Box>

          {/* New Selected FIR Tile */}
          <Box className="contrail-metrics-panel__tile">
            {/* Section 1: All Individual FIR Metrics */}
            <Box display="flex" flexWrap="wrap" className="contrail-metrics-panel__row">
              {/* Column 1: FIR Metadata (ICAO, type, controlled by with values
                 to the right of the label) */}
              <Box className="contrail-metrics-panel__fir-metadata">
                {/* Field 1: ICAO */}
                <Box
                  display="flex"
                  alignItems="center"
                  className="contrail-metrics-panel__fir-field"
                >
                  <span className="contrail-metrics-panel__fir-field-label">ICAO</span>
                  <span className="contrail-metrics-panel__fir-code">{activeFir.firIcao}</span>
                </Box>

                {/* Field 2: type */}
                <Box
                  display="flex"
                  alignItems="center"
                  className="contrail-metrics-panel__fir-field"
                >
                  <span className="contrail-metrics-panel__fir-field-label">type</span>
                  <FirTypeLabelWithModal firType={activeFir.type} />
                </Box>

                {/* Field 3: Controlled by */}
                {(() => {
                  const managingCountries = getManagingCountriesForFir(activeFir, filters.year);
                  if (managingCountries.length === 0) return null;
                  return (
                    <Box
                      display="flex"
                      alignItems="center"
                      flexWrap="wrap"
                      className="contrail-metrics-panel__fir-field"
                    >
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
                    </Box>
                  );
                })()}
              </Box>

              {/* Column 2: Total contrail impact + More metrics expandable
                 section */}
              <Box className="contrail-metrics-panel__selected-fir-hero">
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
                      <Box className="contrail-metrics-panel__selected-fir-metric">
                        <span className="contrail-metrics-panel__selected-fir-label">
                          Contrail impact of controlled FIRs
                        </span>
                        <MetricValue value={activeFir.percentOfFirTotal || '100%'} />
                      </Box>

                      {/* Metric 2 (Second): Contrail mean radiative forcing */}
                      <Box className="contrail-metrics-panel__selected-fir-metric">
                        <span className="contrail-metrics-panel__selected-fir-label">
                          Contrail mean radiative forcing
                        </span>
                        <div className="contrail-metrics-panel__density-value">
                          <MetricValue value={formatMwPerSqM(activeFir.meanRfMwPerSqM)} />
                        </div>
                        {activeFir.impactDensityRank != null && (
                          <Box className="contrail-metrics-panel__density-rank">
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
                          </Box>
                        )}
                        <span className="contrail-metrics-panel__selected-fir-note">
                          (area:{' '}
                          {activeFir.areaSqKm && activeFir.areaSqKm > 0
                            ? Math.round(activeFir.areaSqKm).toLocaleString() + ' km²'
                            : 'N/A'}
                          )
                        </span>
                      </Box>
                    </>
                  }
                />
              </Box>
            </Box>

            {/* Horizontal Divider Line between Section 1 and Section 2 */}
            <Box className="contrail-metrics-panel__divider contrail-metrics-panel__divider--selected-fir" />

            {/* Section 2: Temporal Analysis (dropping the FIR name from the
               title) */}
            <TemporalImpactHeatmap
              filters={filters}
              selectedFirId={activeFir.firId}
              embedded={true}
              hideTitleFirName={true}
            />
          </Box>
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
    </Box>
  );
};

/**
 * Subscribes to the country and FIR data cache, resolves current and
 * prior-year metrics for the selected GWP horizon, and renders the regional
 * impact cards, temporal heatmaps, and ranking/time-series popups.
 */
export const ContrailMetricsPanel = React.memo(ContrailMetricsPanelInner);
