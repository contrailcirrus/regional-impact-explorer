import * as React from 'react';
import { GridAvailability } from '../../utils/dashboard_geo/dashboard_geo_utils';
import { GwpTonnesPerMj } from '../../utils/geo_raster/geo_raster_utils';
import { extractIcaoFromFirId } from '../../utils/metric_formatters/metric_formatters';
import { FilterState } from '../RegionalFilterDrawer/RegionalFilterDrawer';

import './MapControlsOverlay.scss';
import { TimelineScrubberCard } from './TimelineScrubberCard';
import { BoundaryKeyLegend } from './BoundaryKeyLegend';
import { MapStatusBanners } from './MapStatusBanners';
import { DensityColorbarLegend } from './DensityColorbarLegend';
export { MapModeToggleBar } from './MapModeToggleBar';

/** Active raster metric overlay mode on the map. */
export type OverlayMode = 'impact' | 'density';

/** Grid playback modes offered by the timeline controls. */
export type PlaybackMode = 'all' | 'monthly' | 'hourly';

/** Initialization status of the MapLibre GL JS library and map instance. */
export type MapLibreStatus = 'loading' | 'ready' | 'error';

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

/**
 * Returns `prev` if `availability` still has grids for it, or else the first
 * available fallback mode (`'all'` if nothing else is available).
 */
export function reconcilePlaybackModeWithAvailability(
  prev: PlaybackMode,
  availability: GridAvailability
): PlaybackMode {
  if (prev === 'monthly' && !availability.hasMonthly) {
    return availability.hasTotal ? 'all' : availability.hasHourly ? 'hourly' : 'all';
  }
  if (prev === 'hourly' && !availability.hasHourly) {
    return availability.hasTotal ? 'all' : availability.hasMonthly ? 'monthly' : 'all';
  }
  if (prev === 'all' && !availability.hasTotal) {
    return availability.hasMonthly ? 'monthly' : availability.hasHourly ? 'hourly' : 'all';
  }
  return prev;
}

/** Props for the `MapModeToggleBar` toolbar above the map. */
export interface MapModeToggleBarProps {
  readonly overlayMode: OverlayMode;
  readonly onToggleOverlayMode: () => void;
  readonly playbackMode: PlaybackMode;
  readonly gridAvailability: GridAvailability;
  readonly onSelectPlaybackMode: (mode: PlaybackMode) => void;
}

export const TEMPORAL_MODE_OPTIONS = [
  { key: 'all' as const, label: 'Yearly data' },
  { key: 'monthly' as const, label: 'Monthly' },
  { key: 'hourly' as const, label: 'Hourly' },
] as const;

export interface OverlayModeSwitchProps {
  readonly overlayMode: OverlayMode;
  readonly onToggleOverlayMode: () => void;
}

export interface TemporalModeOptionButtonProps {
  readonly modeKey: PlaybackMode;
  readonly label: string;
  readonly isSelected: boolean;
  readonly isDisabled: boolean;
  readonly onSelectPlaybackMode: (mode: PlaybackMode) => void;
}

/**
 * Returns whether the given temporal playback option is disabled based on
 * `availability` (`'monthly'` and `'hourly'` require their respective grids).
 */
export function isTemporalOptionDisabled(
  key: PlaybackMode,
  availability: GridAvailability
): boolean {
  return (
    (key === 'monthly' && !availability.hasMonthly) || (key === 'hourly' && !availability.hasHourly)
  );
}

export interface TimelineStepButtonProps {
  readonly label: string;
  readonly title: string;
  readonly isActive: boolean;
  readonly isHourly: boolean;
  readonly onClick: () => void;
}

export interface TimelineHeaderRowProps {
  readonly titleText: string;
  readonly isBufferingSequence: boolean;
  readonly isPlaying: boolean;
  readonly onTogglePlaying: () => void;
}

export interface TimelineTrackGridProps {
  readonly isMonthly: boolean;
  readonly currentMonthIdx: number;
  readonly currentHourIdx: number;
  readonly year: number;
  readonly onSelectMonthIdx: (idx: number) => void;
  readonly onSelectHourIdx: (idx: number) => void;
}

export interface TimelineScrubberCardProps {
  readonly playbackMode: PlaybackMode;
  readonly currentMonthIdx: number;
  readonly currentHourIdx: number;
  readonly year: number;
  readonly isPlaying: boolean;
  readonly isBufferingSequence: boolean;
  readonly onTogglePlaying: () => void;
  readonly onSelectMonthIdx: (idx: number) => void;
  readonly onSelectHourIdx: (idx: number) => void;
}

/**
 * Returns whether `selectedFirId` matches any international FIR identifier in
 * `firIntFirIds` (either by full `FIR_ID` or by 4-letter ICAO prefix).
 *
 * @visibleForTesting
 */
export function isSelectedFirInternational(
  selectedFirId: string | null | undefined,
  firIntFirIds: readonly string[] | null | undefined
): boolean {
  const cleanSelectedFirId = selectedFirId?.trim().toUpperCase() ?? '';
  if (!cleanSelectedFirId || !firIntFirIds || firIntFirIds.length === 0) {
    return false;
  }
  const selectedIcao = extractIcaoFromFirId(cleanSelectedFirId);
  return firIntFirIds.some((id) => {
    const cleanIntId = id.trim().toUpperCase();
    return (
      cleanIntId === cleanSelectedFirId ||
      (selectedIcao !== '' && extractIcaoFromFirId(cleanIntId) === selectedIcao)
    );
  });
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

export interface MapStatusBannersProps {
  readonly mapLibreStatus: MapLibreStatus;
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
  readonly gwp: NonNullable<FilterState['gwp']>;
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
  readonly onTogglePlaying: () => void;
  readonly onSelectMonthIdx: (idx: number) => void;
  readonly onSelectHourIdx: (idx: number) => void;
  readonly mapLibreStatus: MapLibreStatus;
  readonly gridStatus: GridStatus;
  readonly gridLoadProgress: GridLoadProgress;
  readonly overlayMode: OverlayMode;
  readonly country: string;
  readonly year: number;
  readonly gwp?: FilterState['gwp'];
  readonly selectedFirId: string | null;
  readonly gridValueMax: number | undefined;
  readonly gridGwpFactors: GwpTonnesPerMj | undefined;
  readonly activeGridDimensions: GridDimensions;
}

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
