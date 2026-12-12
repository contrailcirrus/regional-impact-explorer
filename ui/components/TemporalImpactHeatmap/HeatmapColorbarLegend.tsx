import * as React from 'react';
import {
  HEATMAP_GRID_HEIGHT,
  HEATMAP_GRID_WIDTH,
} from '../../utils/temporal_heatmap_model/temporal_heatmap_model';
import './TemporalImpactHeatmap.scss';
import type { HeatmapColorbarLegendProps } from './TemporalImpactHeatmap.types';

export const HeatmapColorbarLegend = React.memo(
  ({ gradientId, unitLabel, legendTicks, legendScale, formatFn }: HeatmapColorbarLegendProps) => {
    const legendX = HEATMAP_GRID_WIDTH + 12;
    const legendWidth = 10;
    const legendHeight = HEATMAP_GRID_HEIGHT;
    return (
      <>
        <rect
          x={legendX}
          y={0}
          width={legendWidth}
          height={legendHeight}
          rx={2}
          className="temporal-heatmap__legend-gradient"
          style={{ fill: `url(#${gradientId})` }}
        />
        <g transform={`translate(${legendX + legendWidth}, 0)`}>
          {legendTicks.map((tickVal) => (
            <g key={tickVal} transform={`translate(0, ${legendScale(tickVal)})`}>
              <line x2={6} stroke="currentColor" />
              <text x={9} dy="0.32em" className="temporal-heatmap__legend-tick">
                {formatFn(tickVal)}
              </text>
            </g>
          ))}
        </g>
        <text
          transform="rotate(-90)"
          y={legendX + legendWidth + 46}
          x={-legendHeight / 2}
          className="temporal-heatmap__axis-title"
        >
          {unitLabel}
        </text>
      </>
    );
  }
);
