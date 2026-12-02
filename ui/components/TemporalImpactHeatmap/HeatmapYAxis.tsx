import * as React from 'react';
import { parseNonNegativeInteger } from '../../utils/metric_formatters/metric_formatters';
import { HEATMAP_GRID_HEIGHT } from '../../utils/temporal_heatmap_model/temporal_heatmap_model';
import './TemporalImpactHeatmap.scss';
import type { HeatmapYAxisProps } from './TemporalImpactHeatmap.types';

export const HeatmapYAxis = React.memo(({ hourLabels, yScale, cellHeight }: HeatmapYAxisProps) => (
  <>
    <g>
      {hourLabels.map((hourStr) => {
        const tickY = (yScale(hourStr) ?? 0) + cellHeight / 2;
        const hourNum = parseNonNegativeInteger(hourStr);
        const tickLabel = hourNum !== null && hourNum % 2 === 0 ? hourStr : '';
        return (
          <g key={hourStr} transform={`translate(0, ${tickY})`}>
            <line x2={-3} stroke="currentColor" />
            {tickLabel !== '' && (
              <text x={-6} dy="0.32em" className="temporal-heatmap__y-tick">
                {tickLabel}
              </text>
            )}
          </g>
        );
      })}
    </g>
    <text
      transform="rotate(-90)"
      y={-42}
      x={-HEATMAP_GRID_HEIGHT / 2}
      className="temporal-heatmap__axis-title"
    >
      Local Hour of Day
    </text>
  </>
));
