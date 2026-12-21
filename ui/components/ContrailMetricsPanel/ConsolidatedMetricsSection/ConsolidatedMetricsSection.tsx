import { Flex, Spin } from 'antd';
import type { MouseEvent } from 'react';
import type { CountryData, FirRecord } from '../../../utils/country_metadata';
import type { MetricDetailsSection } from '../MetricDetailsToggle.types';
import { NOT_AVAILABLE_LABEL } from '../../../utils/metric_formatters/metric_formatters';
import {
  AboveCountryIcon,
  ControlledFirsIcon,
  FirChipSelector,
  ImpactCallouts,
  ImpactDetailsCard,
  OutgoingIcon,
  OverflightIcon,
  PopupIcon,
  RadiativeForcingIcon,
} from '../../MetricsPanelWidgets';

interface ConsolidatedMetricsSectionProps {
  readonly data: CountryData;
  readonly countryDisplayName: string;
  readonly gwpLabel: string;
  readonly outgoingExplorerUrl: string;
  readonly activeFir: FirRecord | null;
  readonly computedFirIdx: number;
  readonly onSelectFir?: (firId: string | null) => void;
  readonly onSelectIdx: (idx: number) => void;
  readonly onMetricDetailsToggle: (section: MetricDetailsSection, expanded: boolean) => void;
  readonly onOutgoingExplorerClick: () => void;
  readonly openRanking: (
    metricKey: string,
    metricTitle: string,
    event: MouseEvent<HTMLElement>,
    firId?: string | null
  ) => void;
  readonly openYoYSeries: (
    metricKey: string,
    metricTitle: string,
    categoryTitle: string,
    event: MouseEvent<HTMLElement>,
    options?: { readonly firId?: string | null }
  ) => void;
}

export const ConsolidatedMetricsSection: React.FC<ConsolidatedMetricsSectionProps> = ({
  data,
  countryDisplayName,
  gwpLabel,
  outgoingExplorerUrl,
  activeFir,
  computedFirIdx,
  onSelectFir,
  onSelectIdx,
  onMetricDetailsToggle,
  onOutgoingExplorerClick,
  openRanking,
  openYoYSeries,
}) => {
  const isLoading = Boolean(data.isLoading);
  const hasFirs = Boolean(data.controlledFirRecords && data.controlledFirRecords.length > 0);
  const impactSublabel = `Contrail impact (CO₂e ${gwpLabel})`;
  return (
    <>
      {/* Headline numbers for the three scopes, in the style of the Impact
         Explorer's summary callouts */}
      <div className="contrail-metrics-panel__callouts">
        <ImpactCallouts
          ariaLabel={`${countryDisplayName} contrail impact summary`}
          items={[
            {
              id: 'above-country',
              value: data.aboveCountryHero.absoluteValue,
              label: 'Above country',
              sublabel: impactSublabel,
              isLoading,
              yoy: data.aboveCountryHero.absoluteYoY,
              onYoYClick: (e) => {
                openYoYSeries(
                  'co2e_gwp_tonnes',
                  `Total contrail impact (${gwpLabel})`,
                  'Above country',
                  e
                );
              },
              rank: data.aboveCountryHero.absoluteRank,
              rankNum: data.aboveCountryHero.absoluteRankNum,
              totalCount: data.aboveCountryHero.totalCount,
              onRankClick: (e) => {
                openRanking('co2e_gwp_tonnes', `Total contrail impact (${gwpLabel})`, e);
              },
            },
            {
              id: 'outgoing-flights',
              value: data.outgoingHero.absoluteValue,
              label: 'Outgoing flights',
              sublabel: impactSublabel,
              isLoading,
              yoy: data.outgoingHero.absoluteYoY,
              onYoYClick: (e) => {
                openYoYSeries(
                  'outgoing_flight_co2e_gwp_tonnes',
                  `Outgoing flights contrail impact (${gwpLabel})`,
                  'All outgoing flights',
                  e
                );
              },
              rank: data.outgoingHero.absoluteRank,
              rankNum: data.outgoingHero.absoluteRankNum,
              totalCount: data.outgoingHero.totalCount,
              onRankClick: (e) => {
                openRanking(
                  'outgoing_flight_co2e_gwp_tonnes',
                  `Total contrail impact (${gwpLabel})`,
                  e
                );
              },
            },
            {
              id: 'controlled-firs',
              value: isLoading || hasFirs ? data.firTotalHero.absoluteValue : NOT_AVAILABLE_LABEL,
              label: 'Controlled FIRs',
              sublabel: impactSublabel,
              isLoading,
              ...(hasFirs
                ? {
                    yoy: data.firTotalHero.absoluteYoY,
                    onYoYClick: (e: MouseEvent<HTMLElement>) => {
                      openYoYSeries(
                        'fir_total_co2e_gwp_tonnes',
                        `Controlled FIRs contrail impact (${gwpLabel})`,
                        'All controlled FIRs',
                        e
                      );
                    },
                    rank: data.firTotalHero.absoluteRank,
                    rankNum: data.firTotalHero.absoluteRankNum,
                    totalCount: data.firTotalHero.totalCount,
                    onRankClick: (e: MouseEvent<HTMLElement>) => {
                      openRanking(
                        'fir_total_co2e_gwp_tonnes',
                        `Controlled FIRs contrail impact (${gwpLabel})`,
                        e
                      );
                    },
                  }
                : {}),
            },
          ]}
        />
      </div>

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

          {/* Column 2: Comparison metrics (headline value is in the callouts) */}
          <div className="contrail-metrics-panel__hero-column">
            <ImpactDetailsCard
              isLoading={Boolean(data.isLoading)}
              metrics={data.aboveCountryHero}
              onDetailsToggle={(expanded) => onMetricDetailsToggle('above country', expanded)}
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
              optionalMetrics={[
                {
                  id: 'mean-radiative-forcing',
                  icon: <RadiativeForcingIcon />,
                  label: 'Contrail mean radiative forcing',
                  value: data.impactDensity,
                  isLoading: Boolean(data.isLoading),
                  size: '14.5px',
                  rank: data.impactDensityRank,
                  rankNum: data.densityRankNum,
                  totalCount: data.totalCountryCount ?? undefined,
                  onRankClick: (e) => {
                    openRanking('mean_rf_mw_per_sq_m', 'Contrail mean radiative forcing', e);
                  },
                },
                {
                  id: 'overflight-impact',
                  icon: <OverflightIcon />,
                  label: 'Contrail impact from overflight',
                  value: data.overflightFraction,
                  isLoading: Boolean(data.isLoading),
                  size: '14.5px',
                },
              ]}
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
                  onClick={onOutgoingExplorerClick}
                >
                  departing flights
                </a>
              ) : (
                'departing flights'
              )}{' '}
              can be attributed to {countryDisplayName}.
            </div>
          </div>

          {/* Column 2: Comparison metrics (headline value is in the callouts) */}
          <div className="contrail-metrics-panel__hero-column">
            <ImpactDetailsCard
              isLoading={Boolean(data.isLoading)}
              metrics={data.outgoingHero}
              onDetailsToggle={(expanded) =>
                onMetricDetailsToggle('all outgoing flights', expanded)
              }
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
                outgoingExplorerUrl
                  ? [
                      {
                        id: 'highest-impact-outgoing-flights',
                        icon: <OutgoingIcon />,
                        label: 'Highest impact outgoing flights',
                        valueContent: (
                          <a
                            href={outgoingExplorerUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="contrail-metrics-panel__explore-link"
                            onClick={onOutgoingExplorerClick}
                            onMouseEnter={(e) =>
                              (e.currentTarget.style.textDecoration = 'underline')
                            }
                            onMouseLeave={(e) => (e.currentTarget.style.textDecoration = 'none')}
                          >
                            Explore flights
                            <PopupIcon size={11} />
                          </a>
                        ),
                      },
                    ]
                  : undefined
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

          {/* Column 2: Comparison metrics (headline value is in the callouts) */}
          <div className="contrail-metrics-panel__hero-column">
            {data.isLoading ? (
              <Flex align="center" className="contrail-metrics-panel__loading">
                <Spin size="medium" className="contrail-metrics-panel__loading-spinner" />
                <div className="contrail-metrics-panel__loading-label">Loading FIR metrics...</div>
              </Flex>
            ) : data.controlledFirRecords && data.controlledFirRecords.length > 0 ? (
              <ImpactDetailsCard
                isLoading={Boolean(data.isLoading)}
                metrics={data.firTotalHero}
                onDetailsToggle={(expanded) =>
                  onMetricDetailsToggle('all controlled FIRs', expanded)
                }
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
                optionalMetrics={[
                  {
                    id: 'fir-mean-radiative-forcing',
                    icon: <RadiativeForcingIcon />,
                    label: 'Contrail mean radiative forcing',
                    value: data.firDensity,
                    isLoading: Boolean(data.isLoading),
                    size: '14.5px',
                    rank: data.firDensityRank,
                    rankNum: data.firDensityRankNum,
                    totalCount: data.totalCountryCount ?? undefined,
                    onRankClick: (e) => {
                      openRanking(
                        'fir_total_mean_rf_mw_per_sq_m',
                        'Controlled FIRs mean radiative forcing',
                        e
                      );
                    },
                  },
                  ...(data.hasInternationalFir
                    ? [
                        {
                          id: 'domestic-fir-impact',
                          icon: <ControlledFirsIcon />,
                          label: `Domestic FIRs impact (${gwpLabel})`,
                          value: data.firDomImpact,
                          isLoading: Boolean(data.isLoading),
                          size: '14.5px',
                        },
                        {
                          id: 'international-fir-impact',
                          icon: <ControlledFirsIcon />,
                          label: `International FIRs impact (${gwpLabel})`,
                          value: data.firIntImpact,
                          isLoading: Boolean(data.isLoading),
                          size: '14.5px',
                        },
                      ]
                    : []),
                ]}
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
                onSelectIdx(idx);
              }}
            />
          </div>
        )}
      </div>
    </>
  );
};
