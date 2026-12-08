import * as React from 'react';
import './TemporalModeOptionButton.scss';
import type { TemporalModeOptionButtonProps } from '../MapControlsOverlay.types';

// todo replace this with Ant's Radio component
export const TemporalModeOptionButton: React.FC<TemporalModeOptionButtonProps> = (props) => {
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
