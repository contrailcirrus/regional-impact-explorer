import { Button, Flex } from 'antd';
import type { MouseEvent } from 'react';
import {
  getManagingCountriesForFir,
  isCountrySelectionMatch,
  isValidCountryIso2,
  resolveCountryIdentifier,
} from '../../../utils/country_metadata';
import type { FirManagingCountry, FirRecord } from '../../../utils/country_metadata';
import {
  FIR_TYPE_INTERNATIONAL,
  formatFirDisplayName,
  formatMwPerSqM,
  formatRankLabel,
  formatTonnesCo2e,
  NOT_AVAILABLE_LABEL,
} from '../../../utils/metric_formatters/metric_formatters';
import {
  FirChipSelector,
  FirTypeLabelWithModal,
  HeroImpactCard,
  MetricValue,
  RankClickableBadge,
} from '../../MetricsPanelWidgets';
import { useFilters } from '../../../hooks/useFilters';
import { usePlausible } from '../../../hooks/usePlausible/usePlausible';
import { useViewMode } from '../../../hooks/useViewMode';
import { TemporalImpactHeatmap } from '../../TemporalImpactHeatmap/TemporalImpactHeatmap';
import type { MetricDetailsSection } from '../MetricDetailsToggle.types';

interface SelectedFirSectionProps {
  readonly activeFir: FirRecord | null;
  readonly controlledFirRecords: readonly FirRecord[];
  readonly computedFirIdx: number;
  readonly firRankDenominator: number | null;
  readonly gwpLabel: string;
  /** Name shown when the selected country controls no FIRs. */
  readonly countryDisplayName: string;
  /** While true, an empty FIR list is not yet reported as "no FIRs". */
  readonly isLoading: boolean;
  readonly onSelectFir?: (firId: string | null) => void;
  readonly onSelectIdx: (idx: number) => void;
  readonly onSelectCountry?: (countryName: string) => void;
  readonly onMetricDetailsToggle: (section: MetricDetailsSection, expanded: boolean) => void;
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

export const SelectedFirSection: React.FC<SelectedFirSectionProps> = ({
  activeFir,
  controlledFirRecords,
  computedFirIdx,
  firRankDenominator,
  gwpLabel,
  countryDisplayName,
  isLoading,
  onSelectFir,
  onSelectIdx,
  onSelectCountry,
  onMetricDetailsToggle,
  openRanking,
  openYoYSeries,
}) => {
  const { filters } = useFilters();
  const { setViewMode } = useViewMode();
  const emitEvent = usePlausible();
  return (
    <>
      {/* Selected FIR Section: New Tile with Selected FIR Heading */}
      {activeFir ? (
        <>
          {/* Selected FIR Heading Bar */}
          <Flex align="center" className="contrail-metrics-panel__heading">
            <span
              className={`contrail-metrics-panel__heading-marker${
                activeFir.type === FIR_TYPE_INTERNATIONAL
                  ? ' contrail-metrics-panel__heading-marker--international'
                  : ' contrail-metrics-panel__heading-marker--domestic'
              }`}
            />
            <div className="contrail-metrics-panel__heading-title">
              {formatFirDisplayName(activeFir.firName)}
            </div>
          </Flex>

          {controlledFirRecords.length > 1 && (
            <div className="contrail-metrics-panel__fir-selector">
              <FirChipSelector
                records={controlledFirRecords}
                computedFirIdx={computedFirIdx}
                activeFir={activeFir}
                onSelectFir={onSelectFir}
                onSelectIdx={onSelectIdx}
              />
            </div>
          )}

          {/* New Selected FIR Tile */}
          <div className="contrail-metrics-panel__tile contrail-metrics-panel__tile--selected-fir">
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
                  onDetailsToggle={(expanded) =>
                    onMetricDetailsToggle('FIR total impact', expanded)
                  }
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
                  optionalMetricsContent={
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
              selectedFirId={activeFir.firId}
              embedded={true}
              hideTitleFirName={true}
            />
          </div>
        </>
      ) : isLoading ? null : (
        <>
          <Flex align="center" className="contrail-metrics-panel__heading">
            <span className="contrail-metrics-panel__heading-marker" />
            <div className="contrail-metrics-panel__heading-title">{countryDisplayName}</div>
          </Flex>
          <div className="contrail-metrics-panel__tile">
            <Flex
              vertical
              align="center"
              justify="center"
              role="status"
              className="contrail-metrics-panel__empty-firs"
            >
              <span>
                {countryDisplayName} doesn&apos;t control any FIRs, so there are no FIR metrics to
                show.
              </span>
              <Button
                type="link"
                onClick={() => {
                  setViewMode('country');
                  emitEvent('metrics-view-mode-select', { 'view-mode': 'country' });
                }}
              >
                See {countryDisplayName} in Country view
              </Button>
            </Flex>
          </div>
        </>
      )}
    </>
  );
};
