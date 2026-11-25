import * as React from 'react';
import {
  HOVER_STROKE_COLOR,
  HOVER_STROKE_WIDTH,
  THRESHOLD_OVERLAY_CLASS,
  THRESHOLD_STROKE_COLOR,
  THRESHOLD_STROKE_WIDTH,
} from '../../utils/opportunity_scale/opportunity_scale';
import { HeatmapCell } from '../../utils/temporal_heatmap_model/temporal_heatmap_model';
import './TemporalImpactHeatmap.scss';
import { HeatmapGridScaleData } from './TemporalImpactHeatmap';

export const HeatmapGridOverlays: React.FC<{
  readonly outlinePath: string;
  readonly activeHoveredCell: HeatmapCell | undefined;
  readonly scales: HeatmapGridScaleData;
}> = ({ outlinePath, activeHoveredCell, scales }) => (
  <>
    {outlinePath !== '' && (
      <g className={`${THRESHOLD_OVERLAY_CLASS} temporal-heatmap__threshold-overlay`}>
        <path
          d={outlinePath}
          fill="none"
          stroke={THRESHOLD_STROKE_COLOR}
          strokeWidth={THRESHOLD_STROKE_WIDTH}
          strokeLinecap="square"
        />
      </g>
    )}
    {activeHoveredCell && (
      <rect
        x={scales.xScale(activeHoveredCell.monthStr) ?? 0}
        y={scales.yScale(activeHoveredCell.hourStr) ?? 0}
        width={scales.cellWidth}
        height={scales.cellHeight}
        fill="none"
        stroke={HOVER_STROKE_COLOR}
        strokeWidth={HOVER_STROKE_WIDTH}
        className="temporal-heatmap__hover-outline"
      />
    )}
  </>
);
