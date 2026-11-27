import * as React from 'react';
import { MAPLIBRE_NETWORK_ERROR_TEXT } from '../../../utils/dashboard_geo/dashboard_geo_utils';
import './MapStatusBanners.scss';
import { GridLoadingOverlay } from '../GridLoadingOverlay/GridLoadingOverlay';
import type { MapStatusBannersProps } from '../MapControlsOverlay.types';

export const MapStatusBanners: React.FC<MapStatusBannersProps> = (props) => {
  const { mapLibreStatus, gridStatus, isBufferingSequence, gridLoadProgress } = props;
  return (
    <>
      {mapLibreStatus === 'loading' && (
        <div className="map-controls__status-banner map-controls__status-banner--initializing">
          Initializing MapLibre GL JS WebGL Tiles...
        </div>
      )}
      {(gridStatus === 'loading' || isBufferingSequence) && mapLibreStatus === 'ready' && (
        <GridLoadingOverlay gridLoadProgress={gridLoadProgress} />
      )}
      {gridStatus === 'no_data' && mapLibreStatus === 'ready' && (
        <div className="map-controls__status-banner map-controls__status-banner--no-data">
          <div className="map-controls__status-title">No Data</div>
          <div className="map-controls__status-message">
            No {props.overlayMode === 'density' ? 'density' : 'impact'} grid data available for{' '}
            {props.year}.
          </div>
        </div>
      )}
      {mapLibreStatus === 'error' && (
        <div className="map-controls__status-banner map-controls__status-banner--error">
          <div className="map-controls__status-title map-controls__status-title--error">
            MapLibre GL JS Library Unavailable
          </div>
          <div className="map-controls__status-message map-controls__status-message--error">
            {MAPLIBRE_NETWORK_ERROR_TEXT}
          </div>
        </div>
      )}
    </>
  );
};
