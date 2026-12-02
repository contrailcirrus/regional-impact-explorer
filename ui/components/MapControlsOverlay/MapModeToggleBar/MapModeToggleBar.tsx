import { Flex } from 'antd';
import * as React from 'react';
import './MapModeToggleBar.scss';
import { OverlayModeSwitch } from '../OverlayModeSwitch/OverlayModeSwitch';
import { TemporalModeOptionButton } from '../TemporalModeOptionButton/TemporalModeOptionButton';
import type { MapModeToggleBarProps } from '../MapControlsOverlay.types';
import { isTemporalOptionDisabled, TEMPORAL_MODE_OPTIONS } from '../utils/utils';

const MapModeToggleBarInner: React.FC<MapModeToggleBarProps> = (props) => (
  <Flex align="center" justify="space-between" wrap="wrap" className="map-controls__mode-bar">
    <Flex align="center" wrap="wrap" className="map-controls__mode-options">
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
    </Flex>
  </Flex>
);

export const MapModeToggleBar = React.memo(MapModeToggleBarInner);
