import * as React from 'react';
import './MapControlsOverlay.scss';
import { TimelineStepButtonProps } from './MapControlsOverlay';

export const TimelineStepButton: React.FC<TimelineStepButtonProps> = (props) => {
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
