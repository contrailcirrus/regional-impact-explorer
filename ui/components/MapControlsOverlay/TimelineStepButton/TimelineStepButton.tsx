import * as React from 'react';
import './TimelineStepButton.scss';
import type { TimelineStepButtonProps } from '../MapControlsOverlay.types';

export const TimelineStepButton: React.FC<TimelineStepButtonProps> = (props) => {
  const { label, title, isActive, isHourly, onClick } = props;
  return (
    <button
      onClick={(event) => {
        onClick(event.detail === 0 ? 'keyboard' : 'button');
      }}
      title={title}
      className={`map-controls__timeline-step${
        isActive ? ' map-controls__timeline-step--active' : ''
      }${isHourly ? ' map-controls__timeline-step--hourly' : ''}`}
    >
      {label}
    </button>
  );
};
