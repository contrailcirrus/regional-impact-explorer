import type { GridAvailability } from '../../utils/dashboard_geo/dashboard_geo_utils';
import type { GwpTonnesPerMj } from '../../utils/geo_raster/geo_raster_utils';
import type { GwpHorizon } from '../../utils/country_metadata';

/** Active raster metric overlay mode on the map. */
export type OverlayMode = 'impact' | 'density';

/** Grid playback modes offered by the timeline controls. */
export type PlaybackMode = 'all' | 'monthly' | 'hourly';

export type TimelineInteractionSource = 'button' | 'keyboard';

/** Loading state of the currently selected heatmap raster grid. */
export type GridStatus = 'loading' | 'ready' | 'no_data';

/** Progress counter while preloading a monthly or hourly grid sequence. */
export interface GridLoadProgress {
  readonly loaded: number;
  readonly total: number;
}

/** Pixel dimensions of the active raster grid. */
export interface GridDimensions {
  readonly width: number;
  readonly height: number;
}

/** Props for the `MapModeToggleBar` toolbar above the map. */
export interface MapModeToggleBarProps {
  readonly overlayMode: OverlayMode;
  readonly onToggleOverlayMode: () => void;
  readonly playbackMode: PlaybackMode;
  readonly gridAvailability: GridAvailability;
  readonly onSelectPlaybackMode: (mode: PlaybackMode) => void;
}

export interface OverlayModeSwitchProps {
  readonly overlayMode: OverlayMode;
  readonly onToggleOverlayMode: () => void;
}

export interface TimelineStepButtonProps {
  readonly label: string;
  readonly title: string;
  readonly isActive: boolean;
  readonly isHourly: boolean;
  readonly onClick: (source: TimelineInteractionSource) => void;
}

export interface TimelineHeaderRowProps {
  readonly titleText: string;
  readonly isBufferingSequence: boolean;
  readonly isPlaying: boolean;
  readonly onTogglePlaying: (source: TimelineInteractionSource) => void;
}

export interface TimelineTrackGridProps {
  readonly isMonthly: boolean;
  readonly currentMonthIdx: number;
  readonly currentHourIdx: number;
  readonly year: number;
  readonly onSelectMonthIdx: (idx: number, source: TimelineInteractionSource) => void;
  readonly onSelectHourIdx: (idx: number, source: TimelineInteractionSource) => void;
}

export interface TimelineScrubberCardProps {
  readonly playbackMode: PlaybackMode;
  readonly currentMonthIdx: number;
  readonly currentHourIdx: number;
  readonly year: number;
  readonly isPlaying: boolean;
  readonly isBufferingSequence: boolean;
  readonly onTogglePlaying: (source: TimelineInteractionSource) => void;
  readonly onSelectMonthIdx: (idx: number, source: TimelineInteractionSource) => void;
  readonly onSelectHourIdx: (idx: number, source: TimelineInteractionSource) => void;
}

export interface BoundaryLegendRowProps {
  readonly swatchClassName: string;
  readonly label: string;
}

export interface BoundaryKeyLegendProps {
  readonly country: string;
  readonly year: number;
  readonly selectedFirId: string | null;
}

export interface GridLoadingOverlayProps {
  readonly gridLoadProgress: GridLoadProgress;
}

export interface MapStatusBannersProps {
  readonly isMapReady: boolean;
  readonly gridStatus: GridStatus;
  readonly isBufferingSequence: boolean;
  readonly gridLoadProgress: GridLoadProgress;
  readonly overlayMode: OverlayMode;
  readonly year: number;
}

export interface ColorbarAxisTicksProps {
  readonly overlayMode: OverlayMode;
  readonly gridValueMax: number;
  readonly activeResolutionScale: number;
  readonly tonnesPerMj: number | undefined;
}

export interface DensityColorbarLegendProps {
  readonly overlayMode: OverlayMode;
  readonly gwp: GwpHorizon;
  readonly gridValueMax: number | undefined;
  readonly gridGwpFactors: GwpTonnesPerMj | undefined;
  readonly activeGridDimensions: GridDimensions;
}

/** Props for the `MapControlsOverlay` floating overlays inside the map. */
export interface MapControlsOverlayProps {
  readonly playbackMode: PlaybackMode;
  readonly currentMonthIdx: number;
  readonly currentHourIdx: number;
  readonly isPlaying: boolean;
  readonly isBufferingSequence: boolean;
  readonly onTogglePlaying: (source: TimelineInteractionSource) => void;
  readonly onSelectMonthIdx: (idx: number, source: TimelineInteractionSource) => void;
  readonly onSelectHourIdx: (idx: number, source: TimelineInteractionSource) => void;
  readonly isMapReady: boolean;
  readonly gridStatus: GridStatus;
  readonly gridLoadProgress: GridLoadProgress;
  readonly overlayMode: OverlayMode;
  readonly selectedFirId: string | null;
  readonly gridValueMax: number | undefined;
  readonly gridGwpFactors: GwpTonnesPerMj | undefined;
  readonly activeGridDimensions: GridDimensions;
}
