import { Box, Typography } from '@mui/material';
import * as React from 'react';
import { MAPLIBRE_NETWORK_ERROR_TEXT } from '../../utils/dashboard_geo/dashboard_geo_utils';
import './MapControlsOverlay.scss';
import { GridLoadingOverlay } from './GridLoadingOverlay';
import type { MapStatusBannersProps } from './MapControlsOverlay.types';

export const MapStatusBanners: React.FC<MapStatusBannersProps> = (props) => {
  const { mapLibreStatus, gridStatus, isBufferingSequence, gridLoadProgress } = props;
  return (
    <>
      {mapLibreStatus === 'loading' && (
        <Box className="map-controls__status-banner map-controls__status-banner--initializing">
          Initializing MapLibre GL JS WebGL Tiles...
        </Box>
      )}
      {(gridStatus === 'loading' || isBufferingSequence) && mapLibreStatus === 'ready' && (
        <GridLoadingOverlay gridLoadProgress={gridLoadProgress} />
      )}
      {gridStatus === 'no_data' && mapLibreStatus === 'ready' && (
        <Box className="map-controls__status-banner map-controls__status-banner--no-data">
          <Typography className="map-controls__status-title">No Data</Typography>
          <Typography className="map-controls__status-message">
            No {props.overlayMode === 'density' ? 'density' : 'impact'} grid data available for{' '}
            {props.year}.
          </Typography>
        </Box>
      )}
      {mapLibreStatus === 'error' && (
        <Box className="map-controls__status-banner map-controls__status-banner--error">
          <Typography className="map-controls__status-title map-controls__status-title--error">
            MapLibre GL JS Library Unavailable
          </Typography>
          <Typography className="map-controls__status-message map-controls__status-message--error">
            {MAPLIBRE_NETWORK_ERROR_TEXT}
          </Typography>
        </Box>
      )}
    </>
  );
};
