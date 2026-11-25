/**
 * @fileoverview Map overlay controls, playback timeline scrubber, boundary
 * legend, status/loading banners, and vertical colorbar legend for the
 * Regional Contrails Dashboard.
 */

import { Box, CircularProgress, Typography } from '@mui/material';
import * as React from 'react';
import { getCountryFirBoundaryInfo, getCountryNameFromIso2 } from '../../utils/country_metadata';
import {
  GridAvailability,
  HOUR_CODES,
  MAPLIBRE_NETWORK_ERROR_TEXT,
} from '../../utils/dashboard_geo/dashboard_geo_utils';
import {
  DENSITY_COLORBAR_GRADIENT,
  densityLegendTickValues,
  formatDensityLegendTick,
  formatImpactLegendTick,
  GwpTonnesPerMj,
  IMPACT_COLORBAR_GRADIENT,
  impactLegendTickValues,
  impactLegendTitle,
  toGwpHorizonKey,
} from '../../utils/geo_raster/geo_raster_utils';
import {
  extractIcaoFromFirId,
  MONTH_FULL_NAMES,
  MONTH_SHORT_NAMES,
} from '../../utils/metric_formatters/metric_formatters';
import { FilterState } from '../RegionalFilterDrawer/RegionalFilterDrawer';

import './MapControlsOverlay.scss';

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

const TEMPORAL_MODE_OPTIONS = [
  { key: 'all' as const, label: 'Yearly data' },
  { key: 'monthly' as const, label: 'Monthly' },
  { key: 'hourly' as const, label: 'Hourly' },
] as const;

interface OverlayModeSwitchProps {
  readonly overlayMode: OverlayMode;
  readonly onToggleOverlayMode: () => void;
}

const OverlayModeSwitch: React.FC<OverlayModeSwitchProps> = (props) => {
  const { overlayMode, onToggleOverlayMode } = props;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={overlayMode === 'density'}
      onClick={onToggleOverlayMode}
      className="map-controls__overlay-switch"
      title="Toggle between Contrail Impact and Flight Density"
    >
      <span
        className={`map-controls__overlay-label map-controls__overlay-label--impact${
          overlayMode === 'impact' ? ' map-controls__overlay-label--active' : ''
        }`}
      >
        🔥 Contrail Impact
      </span>
      <div className={`map-controls__overlay-track map-controls__overlay-track--${overlayMode}`}>
        <div
          className={`map-controls__overlay-thumb map-controls__overlay-thumb--${overlayMode}`}
        />
      </div>
      <span
        className={`map-controls__overlay-label map-controls__overlay-label--density${
          overlayMode === 'density' ? ' map-controls__overlay-label--active' : ''
        }`}
      >
        ✈️ Flight Density
      </span>
    </button>
  );
};

interface TemporalModeOptionButtonProps {
  readonly modeKey: PlaybackMode;
  readonly label: string;
  readonly isSelected: boolean;
  readonly isDisabled: boolean;
  readonly onSelectPlaybackMode: (mode: PlaybackMode) => void;
}

const TemporalModeOptionButton: React.FC<TemporalModeOptionButtonProps> = (props) => {
  const { modeKey, label, isSelected, isDisabled, onSelectPlaybackMode } = props;
  const titleText = isDisabled
    ? `Temporal data not available for ${label}`
    : `Select ${label} view`;
  return (
    <button
      disabled={isDisabled}
      onClick={() => {
        onSelectPlaybackMode(modeKey);
      }}
      className={`map-controls__temporal-option${
        isSelected ? ' map-controls__temporal-option--selected' : ''
      }${isDisabled ? ' map-controls__temporal-option--disabled' : ''}`}
      title={titleText}
    >
      {label}
    </button>
  );
};

/**
 * Returns whether the given temporal playback option is disabled based on
 * `availability` (`'monthly'` and `'hourly'` require their respective grids).
 */
function isTemporalOptionDisabled(key: PlaybackMode, availability: GridAvailability): boolean {
  return (
    (key === 'monthly' && !availability.hasMonthly) || (key === 'hourly' && !availability.hasHourly)
  );
}

const MapModeToggleBarInner: React.FC<MapModeToggleBarProps> = (props) => (
  <Box
    display="flex"
    alignItems="center"
    justifyContent="space-between"
    flexWrap="wrap"
    className="map-controls__mode-bar"
  >
    <Box display="flex" alignItems="center" flexWrap="wrap" className="map-controls__mode-options">
      <OverlayModeSwitch
        overlayMode={props.overlayMode}
        onToggleOverlayMode={props.onToggleOverlayMode}
      />
      <div role="group" aria-label="Temporal view mode" className="map-controls__temporal-group">
        {TEMPORAL_MODE_OPTIONS.map(({ key, label }) => (
          <TemporalModeOptionButton
            key={key}
            modeKey={key}
            label={label}
            isSelected={props.playbackMode === key}
            isDisabled={isTemporalOptionDisabled(key, props.gridAvailability)}
            onSelectPlaybackMode={props.onSelectPlaybackMode}
          />
        ))}
      </div>
    </Box>
  </Box>
);

/**
 * Toolbar rendered above the MapLibre viewport with the Contrail Impact vs.
 * Flight Density switch and the Yearly / Monthly / Hourly temporal mode
 * buttons.
 */
export const MapModeToggleBar = React.memo(MapModeToggleBarInner);

interface TimelineStepButtonProps {
  readonly label: string;
  readonly title: string;
  readonly isActive: boolean;
  readonly isHourly: boolean;
  readonly onClick: () => void;
}

const TimelineStepButton: React.FC<TimelineStepButtonProps> = (props) => {
  const { label, title, isActive, isHourly, onClick } = props;
  return (
    <button
      onClick={onClick}
      title={title}
      className={`map-controls__timeline-step${
        isActive ? ' map-controls__timeline-step--active' : ''
      }${isHourly ? ' map-controls__timeline-step--hourly' : ''}`}
    >
      {label}
    </button>
  );
};

interface TimelineHeaderRowProps {
  readonly titleText: string;
  readonly isBufferingSequence: boolean;
  readonly isPlaying: boolean;
  readonly onTogglePlaying: () => void;
}

const TimelineHeaderRow: React.FC<TimelineHeaderRowProps> = (props) => {
  const { titleText, isBufferingSequence, isPlaying, onTogglePlaying } = props;
  const playTitle = isPlaying ? 'Pause timeline playback' : 'Resume timeline playback';
  return (
    <Box
      display="flex"
      alignItems="center"
      justifyContent="space-between"
      className="map-controls__timeline-header"
    >
      <Box display="flex" alignItems="center" className="map-controls__timeline-heading">
        <Typography className="map-controls__timeline-title">{titleText}</Typography>
        {isBufferingSequence && <span className="map-controls__buffering-badge">Buffering...</span>}
      </Box>
      <Box display="flex" alignItems="center" className="map-controls__timeline-actions">
        {!isBufferingSequence && (
          <button
            onClick={onTogglePlaying}
            className={`map-controls__play-pause${
              isPlaying ? ' map-controls__play-pause--playing' : ''
            }`}
            title={playTitle}
          >
            <span>{isPlaying ? '⏸' : '▶'}</span>
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
        )}
      </Box>
    </Box>
  );
};

interface TimelineTrackGridProps {
  readonly isMonthly: boolean;
  readonly currentMonthIdx: number;
  readonly currentHourIdx: number;
  readonly year: number;
  readonly onSelectMonthIdx: (idx: number) => void;
  readonly onSelectHourIdx: (idx: number) => void;
}

const TimelineTrackGrid: React.FC<TimelineTrackGridProps> = (props) => {
  const { isMonthly, currentMonthIdx, currentHourIdx, year } = props;
  return (
    <Box
      className={`map-controls__timeline-grid${
        isMonthly ? ' map-controls__timeline-grid--monthly' : ' map-controls__timeline-grid--hourly'
      }`}
    >
      {isMonthly
        ? MONTH_SHORT_NAMES.map((shortName, idx) => (
            <TimelineStepButton
              key={shortName}
              label={shortName}
              title={`Jump to ${MONTH_FULL_NAMES[idx]} ${year} ` + '(pauses playback)'}
              isActive={idx === currentMonthIdx}
              isHourly={false}
              onClick={() => {
                props.onSelectMonthIdx(idx);
              }}
            />
          ))
        : HOUR_CODES.map((hCode, idx) => (
            <TimelineStepButton
              key={hCode}
              label={hCode}
              title={`Jump to Local Hour ${hCode}:00 (pauses playback)`}
              isActive={idx === currentHourIdx}
              isHourly={true}
              onClick={() => {
                props.onSelectHourIdx(idx);
              }}
            />
          ))}
    </Box>
  );
};

interface TimelineScrubberCardProps {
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

const TimelineScrubberCard: React.FC<TimelineScrubberCardProps> = (props) => {
  const isMonthly = props.playbackMode === 'monthly';
  const titleText = isMonthly
    ? `${MONTH_FULL_NAMES[props.currentMonthIdx]} ${props.year}`
    : `Local Hour ${HOUR_CODES[props.currentHourIdx]}:00`;
  return (
    <Box className="map-controls__timeline-card">
      <TimelineHeaderRow
        titleText={titleText}
        isBufferingSequence={props.isBufferingSequence}
        isPlaying={props.isPlaying}
        onTogglePlaying={props.onTogglePlaying}
      />
      <TimelineTrackGrid
        isMonthly={isMonthly}
        currentMonthIdx={props.currentMonthIdx}
        currentHourIdx={props.currentHourIdx}
        year={props.year}
        onSelectMonthIdx={props.onSelectMonthIdx}
        onSelectHourIdx={props.onSelectHourIdx}
      />
    </Box>
  );
};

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

interface BoundaryLegendRowProps {
  readonly swatchClassName: string;
  readonly label: string;
}

const BoundaryLegendRow: React.FC<BoundaryLegendRowProps> = ({ swatchClassName, label }) => (
  <Box display="flex" alignItems="center" className="map-controls__boundary-row">
    <span className={swatchClassName} />
    <span className="map-controls__boundary-label">{label}</span>
  </Box>
);

interface BoundaryKeyLegendProps {
  readonly country: string;
  readonly year: number;
  readonly selectedFirId: string | null;
}

const BoundaryKeyLegend: React.FC<BoundaryKeyLegendProps> = ({ country, year, selectedFirId }) => {
  const boundaryInfo = getCountryFirBoundaryInfo(country, year);
  const hasDom = Boolean(boundaryInfo?.hasDomesticFir);
  const hasInt = Boolean(boundaryInfo?.hasInternationalFir);
  const firLabel = selectedFirId ? extractIcaoFromFirId(selectedFirId) || selectedFirId : '';
  const countryLabel = getCountryNameFromIso2(country, year) || country;
  const isSelectedInternational = isSelectedFirInternational(
    selectedFirId,
    boundaryInfo?.firIntFirId
  );
  return (
    <Box className="map-controls__boundary-card">
      <BoundaryLegendRow
        swatchClassName="map-controls__boundary-swatch map-controls__boundary-swatch--country"
        label={`Country border (${countryLabel})`}
      />
      {hasDom && (
        <BoundaryLegendRow
          swatchClassName="map-controls__boundary-swatch map-controls__boundary-swatch--domestic"
          label="Domestic FIR"
        />
      )}
      {hasInt && (
        <BoundaryLegendRow
          swatchClassName="map-controls__boundary-swatch map-controls__boundary-swatch--international"
          label="International FIR"
        />
      )}
      {selectedFirId && (
        <BoundaryLegendRow
          swatchClassName={`map-controls__boundary-swatch map-controls__boundary-swatch--selected${
            isSelectedInternational
              ? ' map-controls__boundary-swatch--international'
              : ' map-controls__boundary-swatch--domestic'
          }`}
          label={`Selected FIR highlight (${firLabel})`}
        />
      )}
    </Box>
  );
};

const GridLoadingOverlay: React.FC<{
  readonly gridLoadProgress: GridLoadProgress;
}> = ({ gridLoadProgress }) => {
  const { loaded, total } = gridLoadProgress;
  const pct = total > 0 ? Math.min(100, Math.round((loaded / total) * 100)) : 0;
  return (
    <Box
      className={`map-controls__grid-loading${
        total > 1 ? ' map-controls__grid-loading--multiple' : ''
      }`}
    >
      <Box display="flex" alignItems="center" className="map-controls__grid-loading-message">
        <CircularProgress size={22} className="map-controls__grid-loading-spinner" />
        <Typography className="map-controls__grid-loading-label">
          Loading heatmap grid...
        </Typography>
      </Box>
      {total > 1 && (
        <Box className="map-controls__progress">
          <Box className="map-controls__progress-track">
            <Box
              className="map-controls__progress-bar"
              style={{
                width: `${pct}%`,
              }}
            />
          </Box>
          <Typography className="map-controls__progress-text">
            {loaded} / {total} grids loaded
          </Typography>
        </Box>
      )}
    </Box>
  );
};

interface MapStatusBannersProps {
  readonly mapLibreStatus: MapLibreStatus;
  readonly gridStatus: GridStatus;
  readonly isBufferingSequence: boolean;
  readonly gridLoadProgress: GridLoadProgress;
  readonly overlayMode: OverlayMode;
  readonly year: number;
}

const MapStatusBanners: React.FC<MapStatusBannersProps> = (props) => {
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

interface ColorbarAxisTicksProps {
  readonly overlayMode: OverlayMode;
  readonly gridValueMax: number;
  readonly activeResolutionScale: number;
  readonly tonnesPerMj: number | undefined;
}

const ColorbarAxisTicks: React.FC<ColorbarAxisTicksProps> = (props) => {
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

interface DensityColorbarLegendProps {
  readonly overlayMode: OverlayMode;
  readonly gwp: NonNullable<FilterState['gwp']>;
  readonly gridValueMax: number | undefined;
  readonly gridGwpFactors: GwpTonnesPerMj | undefined;
  readonly activeGridDimensions: GridDimensions;
}

const DensityColorbarLegend: React.FC<DensityColorbarLegendProps> = (props) => {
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
