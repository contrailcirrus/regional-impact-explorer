import React, { useMemo } from 'react';
import {
  COMPACT_AXES_MARGIN,
  HEATMAP_GRID_HEIGHT,
  HEATMAP_GRID_WIDTH,
  HEATMAP_MARGIN,
} from '../../utils/temporal_heatmap_model/temporal_heatmap_model';
import './TemporalImpactHeatmap.scss';
import { HeatmapCellRects } from './HeatmapCellRects';
import { HeatmapGridOverlays } from './HeatmapGridOverlays';
import { HeatmapXAxisAndTitle } from './HeatmapXAxisAndTitle';
import { HeatmapYAxis } from './HeatmapYAxis';
import { HeatmapCompactAxes } from './HeatmapCompactAxes';
import { HeatmapColorbarLegend } from './HeatmapColorbarLegend';
import { HeatmapHatchLegend } from './HeatmapHatchLegend';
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
    compactAxes = false,
    horizontalColorbar = false,
    gridHeight = HEATMAP_GRID_HEIGHT,
  } = props;
  const d3Lib = getD3Lib();
  const resolvedImpactMatrix = activeImpactMatrix ?? matrix;
  const scales = useMemo(
    () => buildHeatmapBandScales(d3Lib, monthLabels, hourLabels, gridHeight),
    [d3Lib, monthLabels, hourLabels, gridHeight]
  );
  const gridModel = useMemo(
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
  const legendProps = useMemo(() => {
    if (!d3Lib || !gridModel) return null;
    const legendDomainMax = mode === 'opportunity' ? 1.0 : gridModel.maxVal;
    const linearLegend = d3Lib
      .scaleLinear()
      .domain([0, legendDomainMax])
      .range([HEATMAP_GRID_HEIGHT, 0]);
    return {
      legendScale: (tickVal: number) => linearLegend(tickVal) ?? 0,
      formatFn: resolveLegendTickFormatter(d3Lib, mode, gridModel.maxVal),
      legendTicks: linearLegend.ticks(horizontalColorbar ? 4 : 5),
    };
  }, [d3Lib, mode, gridModel?.maxVal, horizontalColorbar]);
  const activeHoveredCell = useMemo(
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
  const cellRectsNode = useMemo(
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
          highlightRule={highlightRule}
          onCellHover={onCellHover}
          onCellLeave={onCellLeave}
        />
      ) : null,
    [gridModel, mode, scales, highlightRule, onCellHover, onCellLeave]
  );

  if (!scales || !gridModel || !legendProps) {
    return <svg className="temporal-heatmap__svg" />;
  }
  const marginTop = compactAxes ? 26 : HEATMAP_MARGIN.top;
  const marginLeft = compactAxes ? COMPACT_AXES_MARGIN.left : HEATMAP_MARGIN.left;
  const marginRight = horizontalColorbar ? 4 : HEATMAP_MARGIN.right;
  const marginBottom = compactAxes ? COMPACT_AXES_MARGIN.bottom : HEATMAP_MARGIN.bottom;
  const totalWidth = HEATMAP_GRID_WIDTH + marginLeft + marginRight;
  const totalHeight = gridHeight + marginTop + marginBottom;
  const legendDomainMax = mode === 'opportunity' ? 1.0 : gridModel.maxVal;
  return (
    <>
      <svg viewBox={`0 0 ${totalWidth} ${totalHeight}`} className="temporal-heatmap__svg">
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
        <g className="heatmap-grid-group" transform={`translate(${marginLeft}, ${marginTop})`}>
          {/* Marks the cell area for HeatmapFlowConnector to measure */}
          <rect
            className="temporal-heatmap__grid-bounds"
            width={HEATMAP_GRID_WIDTH}
            height={gridHeight}
            fill="none"
            pointerEvents="none"
          />
          {cellRectsNode}
          <HeatmapGridOverlays
            outlinePath=""
            activeHoveredCell={activeHoveredCell}
            scales={scales}
          />
          {compactAxes ? (
            <>
              <text x={HEATMAP_GRID_WIDTH / 2} y={-10} className="temporal-heatmap__chart-title">
                {title}
              </text>
              <HeatmapCompactAxes
                monthLabels={monthLabels}
                hourLabels={hourLabels}
                xScale={scales.xScale}
                yScale={scales.yScale}
                cellWidth={scales.cellWidth}
                cellHeight={scales.cellHeight}
                gridHeight={gridHeight}
              />
            </>
          ) : (
            <>
              <HeatmapXAxisAndTitle
                monthLabels={monthLabels}
                xScale={scales.xScale}
                cellWidth={scales.cellWidth}
                title={title}
                gridHeight={gridHeight}
                // Centred on the whole SVG, not the grid, which sits right of
                // centre past the hour axis.
                titleX={totalWidth / 2 - marginLeft}
              />
              <HeatmapYAxis
                hourLabels={hourLabels}
                yScale={scales.yScale}
                cellHeight={scales.cellHeight}
                gridHeight={gridHeight}
              />
            </>
          )}
          {!horizontalColorbar && (
            <HeatmapColorbarLegend
              gradientId={gradientId}
              unitLabel={unitLabel}
              legendTicks={legendProps.legendTicks}
              legendScale={legendProps.legendScale}
              formatFn={legendProps.formatFn}
            />
          )}
        </g>
      </svg>
      {horizontalColorbar && (
        <div className="temporal-heatmap__inline-legend">
          <div className="temporal-heatmap__inline-legend-bar-row">
            <span className="temporal-heatmap__inline-legend-bound">
              {mode === 'opportunity' ? 'Lower' : legendProps.formatFn(0)}
            </span>
            <div
              className="temporal-heatmap__inline-legend-bar"
              style={{ background: `linear-gradient(to right, ${colorPalette.join(', ')})` }}
            />
            <span className="temporal-heatmap__inline-legend-bound">
              {mode === 'opportunity' ? 'Higher' : legendProps.formatFn(legendDomainMax)}
            </span>
          </div>
          <div className="temporal-heatmap__inline-legend-unit">{unitLabel}</div>
        </div>
      )}
      {highlightRule && <HeatmapHatchLegend rule={highlightRule} />}
    </>
  );
});
