import * as React from 'react';
import {
  HEATMAP_GRID_HEIGHT,
  HEATMAP_GRID_WIDTH,
} from '../../utils/temporal_heatmap_model/temporal_heatmap_model';
import './TemporalImpactHeatmap.scss';
import type { HeatmapXAxisAndTitleProps } from './TemporalImpactHeatmap.types';

export const HeatmapXAxisAndTitle = React.memo(
  ({ monthLabels, xScale, cellWidth, title }: HeatmapXAxisAndTitleProps) => (
    <>
      <g transform={`translate(0, ${HEATMAP_GRID_HEIGHT})`}>
        {monthLabels.map((monthStr) => {
          const tickX = (xScale(monthStr) ?? 0) + cellWidth / 2;
          return (
            <g key={monthStr} transform={`translate(${tickX}, 0)`}>
              <line y2={3} stroke="currentColor" />
              <text
                transform="rotate(90)"
                x={9}
                y={0}
                dy=".35em"
                className="temporal-heatmap__x-tick"
              >
                {monthStr}
              </text>
            </g>
          );
        })}
      </g>
      <text
        x={HEATMAP_GRID_WIDTH / 2}
        y={HEATMAP_GRID_HEIGHT + 58}
        className="temporal-heatmap__axis-title"
      >
        Month
      </text>
      <text x={HEATMAP_GRID_WIDTH / 2} y={-16} className="temporal-heatmap__chart-title">
        {title}
      </text>
    </>
  )
);
