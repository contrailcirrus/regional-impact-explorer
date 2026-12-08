import * as React from 'react';
import './OverlayModeSwitch.scss';
import type { OverlayModeSwitchProps } from '../MapControlsOverlay.types';

// todo replace this with Ant's Switch component
export const OverlayModeSwitch: React.FC<OverlayModeSwitchProps> = (props) => {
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
