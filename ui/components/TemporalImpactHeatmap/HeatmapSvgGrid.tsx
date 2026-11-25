import * as React from 'react';
import {
  buildThresholdOutlinePath,
  computeHighlightBoundaryEdges,
  HEATMAP_GRID_HEIGHT,
  HEATMAP_MARGIN,
  HEATMAP_TOTAL_WIDTH,
} from '../../utils/temporal_heatmap_model/temporal_heatmap_model';
import './TemporalImpactHeatmap.scss';
import { HeatmapCellRects } from './HeatmapCellRects';
import { HeatmapGridOverlays } from './HeatmapGridOverlays';
import { HeatmapXAxisAndTitle } from './HeatmapXAxisAndTitle';
import { HeatmapYAxis } from './HeatmapYAxis';
import { HeatmapColorbarLegend } from './HeatmapColorbarLegend';
import type { HeatmapSvgGridProps } from './TemporalImpactHeatmap.types';
import {
  buildHeatmapBandScales,
  buildHeatmapComputedGridModel,
  getD3Lib,
  resolveLegendTickFormatter,
} from './utils/utils';

export const HeatmapSvgGrid = React.memo((props: HeatmapSvgGridProps) => {
  const {
    temporalData,
    matrix,
    activeImpactMatrix,
    daysInMonths,
    monthLabels,
    hourLabels,
    title,
    unitLabel,
    gradientId,
    colorPalette,
    mode,
    scoreMatrix,
    congestionMatrix,
    normImpactMatrix,
    rawCongestionMatrix,
    impactPercentileMatrix,
    highlightRule,
    hoveredCoord,
    onCellHover,
    onCellLeave,
  } = props;
  const d3Lib = getD3Lib();
  const resolvedImpactMatrix = activeImpactMatrix ?? matrix;
  const scales = React.useMemo(
    () => buildHeatmapBandScales(d3Lib, monthLabels, hourLabels),
    [d3Lib, monthLabels, hourLabels]
  );
  const gridModel = React.useMemo(
    () => buildHeatmapComputedGridModel(d3Lib, props, resolvedImpactMatrix),
    [
      d3Lib,
      temporalData,
      matrix,
      resolvedImpactMatrix,
      daysInMonths,
      hourLabels,
      monthLabels,
      mode,
      scoreMatrix,
      congestionMatrix,
      normImpactMatrix,
      rawCongestionMatrix,
      impactPercentileMatrix,
      colorPalette,
    ]
  );
  const legendProps = React.useMemo(() => {
    if (!d3Lib || !gridModel) return null;
    const legendDomainMax = mode === 'opportunity' ? 1.0 : gridModel.maxVal;
    const linearLegend = d3Lib
      .scaleLinear()
      .domain([0, legendDomainMax])
      .range([HEATMAP_GRID_HEIGHT, 0]);
    return {
      legendScale: (tickVal: number) => linearLegend(tickVal) ?? 0,
      formatFn: resolveLegendTickFormatter(d3Lib, mode, gridModel.maxVal),
      legendTicks: linearLegend.ticks(5),
    };
  }, [d3Lib, mode, gridModel?.maxVal]);
  const outlinePath = React.useMemo(() => {
    if (!gridModel || !scales) return '';
    const edges = computeHighlightBoundaryEdges(gridModel.cells, highlightRule);
    return edges.length > 0
      ? buildThresholdOutlinePath(
          edges,
          scales.xScale,
          scales.yScale,
          scales.cellWidth,
          scales.cellHeight
        )
      : '';
  }, [gridModel, scales, highlightRule]);
  const activeHoveredCell = React.useMemo(
    () =>
      hoveredCoord &&
      gridModel &&
      hoveredCoord.hourIdx >= 0 &&
      hoveredCoord.hourIdx < 24 &&
      hoveredCoord.monthIdx >= 0 &&
      hoveredCoord.monthIdx < 12
        ? gridModel.cells[hoveredCoord.hourIdx * 12 + hoveredCoord.monthIdx]
        : undefined,
    [gridModel, hoveredCoord]
  );
  const cellRectsNode = React.useMemo(
    () =>
      scales && gridModel ? (
        <HeatmapCellRects
          cells={gridModel.cells}
          mode={mode}
          colorScale={gridModel.colorScale}
          xScale={scales.xScale}
          yScale={scales.yScale}
          cellWidth={scales.cellWidth}
          cellHeight={scales.cellHeight}
          onCellHover={onCellHover}
          onCellLeave={onCellLeave}
        />
      ) : null,
    [gridModel, mode, scales, onCellHover, onCellLeave]
  );

  if (!scales || !gridModel || !legendProps) {
    return <svg className="temporal-heatmap__svg" />;
  }
  const totalHeight = HEATMAP_GRID_HEIGHT + HEATMAP_MARGIN.top + HEATMAP_MARGIN.bottom;
  return (
    <svg viewBox={`0 0 ${HEATMAP_TOTAL_WIDTH} ${totalHeight}`} className="temporal-heatmap__svg">
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="100%" x2="0%" y2="0%">
          {colorPalette.map((col, idx) => (
            <stop
              key={col}
              offset={`${(idx / (colorPalette.length - 1)) * 100}%`}
              stopColor={col}
            />
          ))}
        </linearGradient>
      </defs>
      <g
        className="heatmap-grid-group"
        transform={`translate(${HEATMAP_MARGIN.left}, ${HEATMAP_MARGIN.top})`}
      >
        {cellRectsNode}
        <HeatmapGridOverlays
          outlinePath={outlinePath}
          activeHoveredCell={activeHoveredCell}
          scales={scales}
        />
        <HeatmapXAxisAndTitle
          monthLabels={monthLabels}
          xScale={scales.xScale}
          cellWidth={scales.cellWidth}
          title={title}
        />
        <HeatmapYAxis
          hourLabels={hourLabels}
          yScale={scales.yScale}
          cellHeight={scales.cellHeight}
        />
        <HeatmapColorbarLegend
          gradientId={gradientId}
          unitLabel={unitLabel}
          legendTicks={legendProps.legendTicks}
          legendScale={legendProps.legendScale}
          formatFn={legendProps.formatFn}
        />
      </g>
    </svg>
  );
});
