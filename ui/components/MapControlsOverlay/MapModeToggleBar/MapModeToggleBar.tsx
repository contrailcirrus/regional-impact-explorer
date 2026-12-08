import { Flex, Radio } from 'antd';
import * as React from 'react';
import './MapModeToggleBar.scss';
import { OverlayModeSwitch } from '../OverlayModeSwitch/OverlayModeSwitch';
import type { MapModeToggleBarProps } from '../MapControlsOverlay.types';
import { isTemporalOptionDisabled, TEMPORAL_MODE_OPTIONS } from '../utils/utils';

const MapModeToggleBarInner: React.FC<MapModeToggleBarProps> = (props) => (
  <Flex align="center" justify="space-between" wrap="wrap" className="map-controls__mode-bar">
    <Flex align="center" wrap="wrap" className="map-controls__mode-options">
      <OverlayModeSwitch
        overlayMode={props.overlayMode}
        onToggleOverlayMode={props.onToggleOverlayMode}
      />

      <Radio.Group
        aria-label="Temporal view mode"
        className="map-controls__temporal-group"
        value={props.playbackMode}
        onChange={(event) => props.onSelectPlaybackMode(event.target.value)}
        optionType="button"
        buttonStyle="solid"
      >
        {TEMPORAL_MODE_OPTIONS.map(({ key, label }) => (
          <Radio.Button
            key={key}
            value={key}
            disabled={isTemporalOptionDisabled(key, props.gridAvailability)}
            title={
              isTemporalOptionDisabled(key, props.gridAvailability)
                ? `Temporal data not available for ${label}`
                : `Select ${label} view`
            }
          >
            {label}
          </Radio.Button>
        ))}
      </Radio.Group>
    </Flex>
  </Flex>
);

export const MapModeToggleBar = React.memo(MapModeToggleBarInner);
