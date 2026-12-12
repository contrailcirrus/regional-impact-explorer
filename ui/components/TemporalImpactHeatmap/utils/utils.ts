import * as d3 from 'd3';
import type {
  D3Window,
  HeatmapComputedGridModel,
  HeatmapGridScaleData,
  HeatmapSvgGridProps,
} from '../TemporalImpactHeatmap.types';
import {
  buildHeatmapCells,
  HEATMAP_GRID_HEIGHT,
  HEATMAP_GRID_WIDTH,
  HEATMAP_MARGIN,
  HEATMAP_TOTAL_WIDTH,
} from '../../../utils/temporal_heatmap_model/temporal_heatmap_model';

export const SLIDER_INSET_LEFT = `${(HEATMAP_MARGIN.left / HEATMAP_TOTAL_WIDTH) * 100}%`;
export const SLIDER_TRACK_WIDTH = `${(HEATMAP_GRID_WIDTH / HEATMAP_TOTAL_WIDTH) * 100}%`;

/** Resolves the D3 library from module import or global window fallback. */
export function getD3Lib(): typeof d3 | undefined {
  return d3 || (typeof window !== 'undefined' ? (window as D3Window).d3 : undefined);
}

/** Builds the cell color scale function for the active heatmap mode. */
function buildHeatmapColorScale(
  d3Lib: typeof d3,
  mode: 'opportunity' | 'impact' | 'count',
  maxVal: number,
  colorPalette: readonly string[]
): (val: number) => string {
  if (mode === 'opportunity') {
    if (d3Lib.interpolateRgbBasis) {
      const seq = d3Lib
        .scaleSequential(d3Lib.interpolateRgbBasis([...colorPalette]))
        .domain([0, 1.0]);
      return (val: number) => seq(val) ?? colorPalette[0];
    }
    const quantize = d3Lib.scaleQuantize<string>().domain([0, 1.0]).range(colorPalette);
    return (val: number) => quantize(val) ?? colorPalette[0];
  }
  const interpolator = d3Lib.interpolateOrRd || d3Lib.interpolateOranges;
  if (interpolator) {
    const seq = d3Lib.scaleSequential(interpolator).domain([0, maxVal]);
    return (val: number) => seq(val) ?? colorPalette[0];
  }
  const quantize = d3Lib.scaleQuantize<string>().domain([0, maxVal]).range(colorPalette);
  return (val: number) => quantize(val) ?? colorPalette[0];
}

/** Selects the D3 tick number formatter for a heatmap colorbar legend. */
export function resolveLegendTickFormatter(
  d3Lib: typeof d3,
  mode: 'opportunity' | 'impact' | 'count',
  maxVal: number
): (val: number) => string {
  if (mode === 'opportunity') return d3Lib.format('.1f');
  if (maxVal >= 10000) return d3Lib.format('.1s');
  if (maxVal < 1) return d3Lib.format('.2f');
  if (maxVal < 10) return d3Lib.format('.1f');
  return d3Lib.format('.0f');
}

/** Computes band scales and cell dimensions for the 24x12 heatmap grid. */
export function buildHeatmapBandScales(
  d3Lib: typeof d3 | undefined,
  monthLabels: readonly string[],
  hourLabels: readonly string[],
  gridHeight: number = HEATMAP_GRID_HEIGHT
): HeatmapGridScaleData | null {
  if (!d3Lib) return null;
  const xBand = d3Lib.scaleBand().domain(monthLabels).range([0, HEATMAP_GRID_WIDTH]).padding(0.01);
  const yBand = d3Lib.scaleBand().domain(hourLabels).range([0, gridHeight]).padding(0.01);
  return {
    xScale: (monthStr: string) => xBand(monthStr),
    yScale: (hourStr: string) => yBand(hourStr),
    cellWidth: xBand.bandwidth(),
    cellHeight: yBand.bandwidth(),
  };
}

/** Computes normalized cells and color scale for a grid. */
export function buildHeatmapComputedGridModel(
  d3Lib: typeof d3 | undefined,
  props: HeatmapSvgGridProps,
  resolvedImpactMatrix: ReadonlyArray<readonly number[]> | undefined
): HeatmapComputedGridModel | null {
  const {
    temporalData,
    matrix,
    daysInMonths,
    monthLabels,
    hourLabels,
    colorPalette,
    mode,
    scoreMatrix,
    congestionMatrix,
    normImpactMatrix,
    rawCongestionMatrix,
    impactPercentileMatrix,
  } = props;
  if (!d3Lib || !temporalData || !matrix || !resolvedImpactMatrix) return null;
  const { cells, maxVal } = buildHeatmapCells({
    matrix,
    activeImpactMatrix: resolvedImpactMatrix,
    temporalData,
    daysInMonths,
    hourLabels,
    monthLabels,
    mode,
    scoreMatrix,
    congestionMatrix,
    normImpactMatrix,
    rawCongestionMatrix,
    impactPercentileMatrix,
  });
  return {
    cells,
    colorScale: buildHeatmapColorScale(d3Lib, mode, maxVal, colorPalette),
    maxVal,
  };
}
