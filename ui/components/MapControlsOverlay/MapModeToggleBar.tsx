import { Box } from '@mui/material';
import * as React from 'react';
import './MapControlsOverlay.scss';
import { OverlayModeSwitch } from './OverlayModeSwitch';
import { TemporalModeOptionButton } from './TemporalModeOptionButton';
import type { MapModeToggleBarProps } from './MapControlsOverlay.types';
import { isTemporalOptionDisabled, TEMPORAL_MODE_OPTIONS } from './utils/utils';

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

export const MapModeToggleBar = React.memo(MapModeToggleBarInner);
