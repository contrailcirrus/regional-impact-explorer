import { Flex, Spin } from 'antd';
import type { MouseEvent } from 'react';
import type { CountryData, FirRecord } from '../../../utils/country_metadata';
import {
  AboveCountryIcon,
  ControlledFirsIcon,
  FirChipSelector,
  hasDisplayValue,
  HeroImpactCard,
  MetricValue,
  OutgoingIcon,
  OverflightIcon,
  PopupIcon,
  RadiativeForcingIcon,
  RankClickableBadge,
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
  openRanking,
  openYoYSeries,
}) => (
  <>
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
            GHGs warming effects from contrails are short lived and hence have more regional impact.
            Explore below how the regional warming could be mitigated.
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
            Regions (FIRs) can be addressed via targeted contrail avoidance regulatory requirements.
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
              onSelectIdx(idx);
            }}
          />
        </div>
      )}
    </div>
  </>
);
