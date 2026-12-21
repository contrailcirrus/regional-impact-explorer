import * as React from 'react';
import { parseNonNegativeInteger } from '../../utils/metric_formatters/metric_formatters';
import { HEATMAP_GRID_WIDTH } from '../../utils/temporal_heatmap_model/temporal_heatmap_model';
import './TemporalImpactHeatmap.scss';
import type { HeatmapCompactAxesProps } from './TemporalImpactHeatmap.types';

/** Hours between labelled ticks on the compact hour axis. */
const COMPACT_HOUR_TICK_STEP = 2;

/**
 * Light axes for the small input heatmaps: an hour label every two hours,
 * month initials, and short axis titles, so the charts can be read on their
 * own without crowding the panel.
 */
export const HeatmapCompactAxes = React.memo(
  ({
    monthLabels,
    hourLabels,
    xScale,
    yScale,
    cellWidth,
    cellHeight,
    gridHeight,
  }: HeatmapCompactAxesProps) => (
    <g className="temporal-heatmap__compact-axes" aria-hidden="true">
      {hourLabels.map((hourStr) => {
        const hourNum = parseNonNegativeInteger(hourStr);
        if (hourNum === null || hourNum % COMPACT_HOUR_TICK_STEP !== 0) return null;
        const tickY = (yScale(hourStr) ?? 0) + cellHeight / 2;
        return (
          <text key={hourStr} x={-5} y={tickY} dy="0.32em" className="temporal-heatmap__y-tick">
            {hourStr}
          </text>
        );
      })}
      <text
        transform="rotate(-90)"
        x={-gridHeight / 2}
        y={-24}
        className="temporal-heatmap__axis-title"
      >
        Local hour
      </text>

      {monthLabels.map((monthStr) => {
        const tickX = (xScale(monthStr) ?? 0) + cellWidth / 2;
        return (
          <text
            key={monthStr}
            x={tickX}
            y={gridHeight + 11}
            className="temporal-heatmap__x-tick temporal-heatmap__x-tick--compact"
          >
            {monthStr.charAt(0)}
          </text>
        );
      })}
      <text x={HEATMAP_GRID_WIDTH / 2} y={gridHeight + 25} className="temporal-heatmap__axis-title">
        Month
      </text>
    </g>
  )
);
