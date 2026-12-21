import { Switch } from 'antd';
import * as React from 'react';
import './OverlayModeSwitch.scss';
import type { OverlayModeSwitchProps } from '../MapControlsOverlay.types';

export const OverlayModeSwitch: React.FC<OverlayModeSwitchProps> = (props) => {
  const { overlayMode, onToggleOverlayMode } = props;

  return (
    <div role="group" aria-label="Overlay mode" className="map-controls__overlay-switch">
      <span
        className={`map-controls__overlay-label map-controls__overlay-label--impact${
          overlayMode === 'impact' ? ' map-controls__overlay-label--active' : ''
        }`}
        style={{ width: '115px' }}
      >
        🔥 Contrail Impact
      </span>
      <Switch
        checked={overlayMode === 'density'}
        onChange={onToggleOverlayMode}
        aria-label="Toggle between Contrail Impact and Flight Density"
        title="Toggle between Contrail Impact and Flight Density"
        className="map-controls__overlay-track"
      />
      <span
        className={`map-controls__overlay-label map-controls__overlay-label--density${
          overlayMode === 'density' ? ' map-controls__overlay-label--active' : ''
        }`}
        style={{ width: '110px' }}
      >
        ✈️ Flight Density
      </span>
    </div>
  );
};
