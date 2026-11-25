import { Box } from '@mui/material';
import * as React from 'react';
import {
  densityLegendTickValues,
  formatDensityLegendTick,
  formatImpactLegendTick,
  impactLegendTickValues,
} from '../../utils/geo_raster/geo_raster_utils';
import './MapControlsOverlay.scss';
import type { ColorbarAxisTicksProps } from './MapControlsOverlay.types';

export const ColorbarAxisTicks: React.FC<ColorbarAxisTicksProps> = (props) => {
  const { overlayMode, gridValueMax, activeResolutionScale, tonnesPerMj } = props;
  const isImpact = overlayMode === 'impact';
  const ticks = isImpact
    ? impactLegendTickValues(gridValueMax)
    : densityLegendTickValues(gridValueMax);
  return (
    <Box
      display="flex"
      flexDirection="column"
      justifyContent="space-between"
      className="map-controls__colorbar-ticks"
    >
      {ticks.map((refVal, idx) => {
        if (refVal === 0) {
          return isImpact ? (
            <span key={refVal} className="map-controls__colorbar-zero">
              0
            </span>
          ) : (
            <span
              key={refVal}
              className="map-controls__colorbar-zero map-controls__colorbar-zero--density"
            >
              0 flights
            </span>
          );
        }
        const label = isImpact
          ? formatImpactLegendTick(refVal, activeResolutionScale, tonnesPerMj)
          : formatDensityLegendTick(refVal, activeResolutionScale, {
              isTop: idx === 0,
            });
        return <span key={refVal}>{label}</span>;
      })}
    </Box>
  );
};
