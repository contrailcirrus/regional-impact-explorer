import * as React from 'react';
import './MapStatusBanners.scss';
import { GridLoadingOverlay } from '../GridLoadingOverlay/GridLoadingOverlay';
import type { MapStatusBannersProps } from '../MapControlsOverlay.types';

export const MapStatusBanners: React.FC<MapStatusBannersProps> = (props) => {
  const { isMapReady, gridStatus, isBufferingSequence, gridLoadProgress } = props;
  return (
    <div className="map-controls__status-region">
      {!isMapReady && (
        <div className="map-controls__status-banner map-controls__status-banner--initializing">
          Initializing DeckGL map...
        </div>
      )}
      {(gridStatus === 'loading' || isBufferingSequence) && isMapReady && (
        <GridLoadingOverlay gridLoadProgress={gridLoadProgress} />
      )}
      {gridStatus === 'no_data' && isMapReady && (
        <div className="map-controls__status-banner map-controls__status-banner--no-data">
          <div className="map-controls__status-title">No Data</div>
          <div className="map-controls__status-message">
            No {props.overlayMode === 'density' ? 'density' : 'impact'} grid data available for{' '}
            {props.year}.
          </div>
        </div>
      )}
    </div>
  );
};
