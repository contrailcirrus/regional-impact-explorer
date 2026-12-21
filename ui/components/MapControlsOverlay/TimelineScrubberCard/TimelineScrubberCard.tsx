import * as React from 'react';
import { HOUR_CODES } from '../../../utils/dashboard_geo/dashboard_geo_utils';
import { MONTH_FULL_NAMES } from '../../../utils/metric_formatters/metric_formatters';
import './TimelineScrubberCard.scss';
import { TimelineHeaderRow } from '../TimelineHeaderRow/TimelineHeaderRow';
import { TimelineTrackGrid } from '../TimelineTrackGrid/TimelineTrackGrid';
import type { TimelineScrubberCardProps } from '../MapControlsOverlay.types';

export const TimelineScrubberCard: React.FC<TimelineScrubberCardProps> = (props) => {
  const isMonthly = props.playbackMode === 'monthly';
  const titleText = isMonthly
    ? `${MONTH_FULL_NAMES[props.currentMonthIdx]} ${props.year}`
    : `Local Hour ${HOUR_CODES[props.currentHourIdx]}:00`;
  return (
    <div className="map-controls__timeline-card">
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
    </div>
  );
};
