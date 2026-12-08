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
}) => {
  const hatchPatternId = `dimmed-hatch-${React.useId().replace(/:/g, '')}`;

  return (
    <>
      <defs>
        <pattern id={hatchPatternId} width="8" height="8" patternUnits="userSpaceOnUse">
          <path d="M0 8L8 0" fill="none" stroke="rgba(0, 0, 0, 0.65)" strokeWidth="1" />
        </pattern>
      </defs>
      {cells.map((cell) => {
        const fill = resolveHeatmapCellFill(cell, mode, colorScale);
        const isDimmed = highlightRule ? !shouldHighlightCell(cell, highlightRule) : false;
        const cellKey = `cell-h-${cell.hourIdx}-m-${cell.monthIdx}`;

        return (
          <React.Fragment key={cellKey}>
            <rect
              className={`${getHeatmapCellClassName(cell.hourIdx, cell.monthIdx)} temporal-heatmap__cell`}
              data-cell-coord={cellKey}
              x={xScale(cell.monthStr) ?? 0}
              y={yScale(cell.hourStr) ?? 0}
              width={cellWidth}
              height={cellHeight}
              fill={fill}
              stroke={CELL_STROKE_COLOR}
              strokeWidth={CELL_STROKE_WIDTH}
              onMouseEnter={() => {
                onCellHover(cell);
              }}
              onMouseLeave={onCellLeave}
            />
            {isDimmed && (
              <rect
                x={xScale(cell.monthStr) ?? 0}
                y={yScale(cell.hourStr) ?? 0}
                width={cellWidth}
                height={cellHeight}
                fill={`url(#${hatchPatternId})`}
                pointerEvents="none"
              />
            )}
          </React.Fragment>
        );
      })}
    </>
  );
};
