import { Box, Typography } from '@mui/material';
import * as React from 'react';
import {
  DENSITY_COLORBAR_GRADIENT,
  IMPACT_COLORBAR_GRADIENT,
  impactLegendTitle,
  toGwpHorizonKey,
} from '../../utils/geo_raster/geo_raster_utils';
import './MapControlsOverlay.scss';
import { ColorbarAxisTicks } from './ColorbarAxisTicks';
import type { DensityColorbarLegendProps } from './MapControlsOverlay.types';

export const DensityColorbarLegend: React.FC<DensityColorbarLegendProps> = (props) => {
  const { overlayMode, gwp, gridValueMax, gridGwpFactors, activeGridDimensions } = props;
  const isImpact = overlayMode === 'impact';
  const tonnesPerMj = gridGwpFactors?.[toGwpHorizonKey(gwp)];
  const activeResolutionScale =
    (activeGridDimensions.width * activeGridDimensions.height) / (1200 * 600) || 1;
  return (
    <Box className="map-controls__colorbar">
      <Typography
        className={`map-controls__colorbar-title${
          isImpact ? '' : ' map-controls__colorbar-title--density'
        }`}
      >
        {isImpact ? impactLegendTitle(tonnesPerMj, gwp) : 'Flight Density'}
      </Typography>
      <Box display="flex" alignItems="stretch" className="map-controls__colorbar-content">
        <Box
          className="map-controls__colorbar-gradient"
          style={{ background: isImpact ? IMPACT_COLORBAR_GRADIENT : DENSITY_COLORBAR_GRADIENT }}
        >
          {isImpact && <Box className="map-controls__colorbar-midline" />}
        </Box>
        {gridValueMax !== undefined && (
          <ColorbarAxisTicks
            overlayMode={overlayMode}
            gridValueMax={gridValueMax}
            activeResolutionScale={activeResolutionScale}
            tonnesPerMj={tonnesPerMj}
          />
        )}
      </Box>
    </Box>
  );
};
