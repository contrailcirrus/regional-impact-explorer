import { getManagingCountriesForFir } from '../../utils/country_metadata/country_metadata';
import type { FirFeatureProperties } from '../../utils/dashboard_geo/dashboard_geo_utils';
import { formatFirDisplayName } from '../../utils/metric_formatters/metric_formatters';

interface FirMapTooltipProps {
  readonly properties: FirFeatureProperties;
  readonly year: number;
}

export const FirMapTooltip = ({ properties, year }: FirMapTooltipProps) => {
  const firName = properties.firname ?? '';
  const firIcao = properties.fir_icao ?? '';
  const firType = properties.firType ?? properties.type ?? 'Unknown';
  const countryCodes =
    properties.fir_to_country_iso2s
      ?.split(',')
      .map((iso) => iso.trim())
      .filter(Boolean) ?? [];

  const managingCountries = getManagingCountriesForFir(
    { fir_to_country_iso2s: countryCodes },
    year
  );
  const normalizedFirType = firType.toLowerCase();
  const firTypeClass =
    normalizedFirType === 'international'
      ? 'mpw-fir-type__label--international'
      : normalizedFirType === 'domestic'
        ? 'mpw-fir-type__label--domestic'
        : '';

  return (
    <>
      <strong className="regional-deck-map__tooltip-title">
        {formatFirDisplayName(firName) || 'Unknown FIR'}
      </strong>
      <div className="regional-deck-map__tooltip-row">
        <span className="contrail-metrics-panel__fir-field-label">Controlled by</span>
        {managingCountries.length > 0 ? (
          managingCountries.map(({ isoA2, name }) => (
            <span className="contrail-metrics-panel__country-chip" key={`${isoA2}-${name}`}>
              {name}
            </span>
          ))
        ) : (
          <span className="contrail-metrics-panel__country-chip">Unknown</span>
        )}
      </div>
      <div className="regional-deck-map__tooltip-row">
        <span className="contrail-metrics-panel__fir-field-label">Type</span>
        <span className={`mpw-fir-type__label ${firTypeClass}`}>{firType}</span>
      </div>
      <div className="regional-deck-map__tooltip-row">
        <span className="contrail-metrics-panel__fir-field-label">ICAO</span>
        <span className="contrail-metrics-panel__fir-code">{firIcao || 'Unknown'}</span>
      </div>
    </>
  );
};
