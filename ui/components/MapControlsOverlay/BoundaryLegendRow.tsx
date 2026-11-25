import { Box } from '@mui/material';
import * as React from 'react';
import './MapControlsOverlay.scss';
import { BoundaryLegendRowProps } from './MapControlsOverlay';

export const BoundaryLegendRow: React.FC<BoundaryLegendRowProps> = ({ swatchClassName, label }) => (
  <Box display="flex" alignItems="center" className="map-controls__boundary-row">
    <span className={swatchClassName} />
    <span className="map-controls__boundary-label">{label}</span>
  </Box>
);
