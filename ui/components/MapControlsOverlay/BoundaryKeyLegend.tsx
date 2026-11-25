import { Box } from '@mui/material';
import * as React from 'react';
import { getCountryFirBoundaryInfo, getCountryNameFromIso2 } from '../../utils/country_metadata';
import { extractIcaoFromFirId } from '../../utils/metric_formatters/metric_formatters';
import './MapControlsOverlay.scss';
import { BoundaryLegendRow } from './BoundaryLegendRow';
import type { BoundaryKeyLegendProps } from './MapControlsOverlay.types';
import { isSelectedFirInternational } from './utils/utils';

export const BoundaryKeyLegend: React.FC<BoundaryKeyLegendProps> = ({
  country,
  year,
  selectedFirId,
}) => {
  const boundaryInfo = getCountryFirBoundaryInfo(country, year);
  const hasDom = Boolean(boundaryInfo?.hasDomesticFir);
  const hasInt = Boolean(boundaryInfo?.hasInternationalFir);
  const firLabel = selectedFirId ? extractIcaoFromFirId(selectedFirId) || selectedFirId : '';
  const countryLabel = getCountryNameFromIso2(country, year) || country;
  const isSelectedInternational = isSelectedFirInternational(
    selectedFirId,
    boundaryInfo?.firIntFirId
  );
  return (
    <Box className="map-controls__boundary-card">
      <BoundaryLegendRow
        swatchClassName="map-controls__boundary-swatch map-controls__boundary-swatch--country"
        label={`Country border (${countryLabel})`}
      />
      {hasDom && (
        <BoundaryLegendRow
          swatchClassName="map-controls__boundary-swatch map-controls__boundary-swatch--domestic"
          label="Domestic FIR"
        />
      )}
      {hasInt && (
        <BoundaryLegendRow
          swatchClassName="map-controls__boundary-swatch map-controls__boundary-swatch--international"
          label="International FIR"
        />
      )}
      {selectedFirId && (
        <BoundaryLegendRow
          swatchClassName={`map-controls__boundary-swatch map-controls__boundary-swatch--selected${
            isSelectedInternational
              ? ' map-controls__boundary-swatch--international'
              : ' map-controls__boundary-swatch--domestic'
          }`}
          label={`Selected FIR highlight (${firLabel})`}
        />
      )}
    </Box>
  );
};
