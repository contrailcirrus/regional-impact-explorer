import * as React from 'react';
import {
  CELL_STROKE_COLOR,
  CELL_STROKE_WIDTH,
} from '../../utils/opportunity_scale/opportunity_scale';
import {
  getHeatmapCellClassName,
  resolveHeatmapCellFill,
  shouldHighlightCell,
} from '../../utils/temporal_heatmap_model/temporal_heatmap_model';
import './TemporalImpactHeatmap.scss';
import type { HeatmapCellRectsProps } from './TemporalImpactHeatmap.types';

export const HeatmapCellRects: React.FC<HeatmapCellRectsProps> = ({
  cells,
  mode,
  colorScale,
  xScale,
  yScale,
  cellWidth,
  cellHeight,
  highlightRule,
  onCellHover,
  onCellLeave,
}) => (
  <>
    {cells.map((cell) => {
      const fill = resolveHeatmapCellFill(cell, mode, colorScale);
      const isDimmed = highlightRule ? !shouldHighlightCell(cell, highlightRule) : false;
      return (
        <rect
          key={`cell-h-${cell.hourIdx}-m-${cell.monthIdx}`}
          className={`${getHeatmapCellClassName(cell.hourIdx, cell.monthIdx)} temporal-heatmap__cell`}
          data-cell-coord={`cell-h-${cell.hourIdx}-m-${cell.monthIdx}`}
          x={xScale(cell.monthStr) ?? 0}
          y={yScale(cell.hourStr) ?? 0}
          width={cellWidth}
          height={cellHeight}
          fill={fill}
          style={isDimmed ? { filter: 'grayscale(55%) brightness(0.75)' } : undefined}
          stroke={CELL_STROKE_COLOR}
          strokeWidth={CELL_STROKE_WIDTH}
          onMouseEnter={() => {
            onCellHover(cell);
          }}
          onMouseLeave={onCellLeave}
        />
      );
    })}
  </>
);
