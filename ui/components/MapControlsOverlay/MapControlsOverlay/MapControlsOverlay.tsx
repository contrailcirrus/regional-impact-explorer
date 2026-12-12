import * as React from 'react';
import type { MapControlsOverlayProps } from '../MapControlsOverlay.types';

import { TimelineScrubberCard } from '../TimelineScrubberCard/TimelineScrubberCard';
import { BoundaryKeyLegend } from '../BoundaryKeyLegend/BoundaryKeyLegend';
import { MapStatusBanners } from '../MapStatusBanners/MapStatusBanners';
import { DensityColorbarLegend } from '../DensityColorbarLegend/DensityColorbarLegend';
import { useFilters } from '../../../hooks/useFilters';

const MapControlsOverlayInner: React.FC<MapControlsOverlayProps> = (props) => {
  const { isMapReady } = props;
  const { filters } = useFilters();
  return (
    <>
      {props.playbackMode !== 'all' && <TimelineScrubberCard {...props} year={filters.year} />}
      {isMapReady && Boolean(filters.country) && (
        <BoundaryKeyLegend
          country={filters.country}
          year={filters.year}
          selectedFirId={props.selectedFirId}
        />
      )}
      <MapStatusBanners {...props} year={filters.year} />
      {isMapReady && props.gridStatus === 'ready' && (
        <DensityColorbarLegend
          overlayMode={props.overlayMode}
          gwp={filters.gwp}
          gridValueMax={props.gridValueMax}
          gridGwpFactors={props.gridGwpFactors}
          activeGridDimensions={props.activeGridDimensions}
        />
      )}
    </>
  );
};

/**
 * Renders the floating map overlays: the interactive monthly/hourly playback
 * scrubber, the country/FIR boundary key, loading/no-data/error banners, and
 * the vertical colorbar legend.
 */
export const MapControlsOverlay = React.memo(MapControlsOverlayInner);
