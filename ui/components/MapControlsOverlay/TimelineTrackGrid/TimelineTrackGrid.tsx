import * as React from 'react';
import { HOUR_CODES } from '../../../utils/dashboard_geo/dashboard_geo_utils';
import {
  MONTH_FULL_NAMES,
  MONTH_SHORT_NAMES,
} from '../../../utils/metric_formatters/metric_formatters';
import './TimelineTrackGrid.scss';
import { TimelineStepButton } from '../TimelineStepButton/TimelineStepButton';
import type { TimelineTrackGridProps } from '../MapControlsOverlay.types';

export const TimelineTrackGrid: React.FC<TimelineTrackGridProps> = (props) => {
  const { isMonthly, currentMonthIdx, currentHourIdx, year } = props;

  return (
    <div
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
              onClick={(source) => {
                props.onSelectMonthIdx(idx, source);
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
              onClick={(source) => {
                props.onSelectHourIdx(idx, source);
              }}
            />
          ))}
    </div>
  );
};
