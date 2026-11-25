import * as React from 'react';
import type { MapControlsOverlayProps } from './MapControlsOverlay.types';

import './MapControlsOverlay.scss';
import { TimelineScrubberCard } from './TimelineScrubberCard';
import { BoundaryKeyLegend } from './BoundaryKeyLegend';
import { MapStatusBanners } from './MapStatusBanners';
import { DensityColorbarLegend } from './DensityColorbarLegend';
export { MapModeToggleBar } from './MapModeToggleBar';
export type {
  BoundaryKeyLegendProps,
  BoundaryLegendRowProps,
  ColorbarAxisTicksProps,
  DensityColorbarLegendProps,
  GridDimensions,
  GridLoadProgress,
  GridLoadingOverlayProps,
  GridStatus,
  MapControlsOverlayProps,
  MapLibreStatus,
  MapModeToggleBarProps,
  MapStatusBannersProps,
  OverlayMode,
  OverlayModeSwitchProps,
  PlaybackMode,
  TemporalModeOptionButtonProps,
  TimelineHeaderRowProps,
  TimelineScrubberCardProps,
  TimelineStepButtonProps,
  TimelineTrackGridProps,
} from './MapControlsOverlay.types';
export {
  isSelectedFirInternational,
  isTemporalOptionDisabled,
  reconcilePlaybackModeWithAvailability,
  TEMPORAL_MODE_OPTIONS,
} from './utils/utils';

const MapControlsOverlayInner: React.FC<MapControlsOverlayProps> = (props) => {
  const isMapReady = props.mapLibreStatus === 'ready';
  return (
    <>
      {props.playbackMode !== 'all' && <TimelineScrubberCard {...props} />}
      {isMapReady && Boolean(props.country) && (
        <BoundaryKeyLegend
          country={props.country}
          year={props.year}
          selectedFirId={props.selectedFirId}
        />
      )}
      <MapStatusBanners {...props} />
      {isMapReady && props.gridStatus === 'ready' && (
        <DensityColorbarLegend
          overlayMode={props.overlayMode}
          gwp={props.gwp ?? 'GWP50'}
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
