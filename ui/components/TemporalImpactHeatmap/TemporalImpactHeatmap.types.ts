import type * as d3 from 'd3';
import type { SigmoidAxisDirection } from '../../utils/opportunity_scale/opportunity_scale';
import type {
  CellHighlightRule,
  HeatmapCell,
  HoveredCellInfo,
  TemporalDataResponse,
} from '../../utils/temporal_heatmap_model/temporal_heatmap_model';

/** Props for the `TemporalImpactHeatmap` component. */
export interface TemporalImpactHeatmapProps {
  readonly selectedFirId?: string | null;
  /**
   * `'fir'` (default) charts one FIR: `selectedFirId`, or the country's first
   * FIR. `'country'` charts the airspace above the selected country and ignores
   * `selectedFirId`.
   */
  readonly scope?: 'fir' | 'country';
  readonly embedded?: boolean;
  readonly hideTitleFirName?: boolean;
}

/** Browser `Window` augmented with an optional global `d3` namespace. */
export interface D3Window extends Window {
  readonly d3?: typeof d3;
}

/** Props for `SigmoidMidpointSlider`. */
export interface SigmoidMidpointSliderProps {
  readonly label: string;
  readonly ariaLabel: string;
  readonly midpoint: number;
  readonly direction: SigmoidAxisDirection;
  /** Transition half-width of this axis's sigmoid; see `IMPACT_SIGMOID_BAND`. */
  readonly band: number;
  readonly onChange: (next: number) => void;
  readonly onChangeComplete: (next: number) => void;
}

/** Props for rendering a single declarative SVG heatmap column. */
export interface HeatmapSvgGridProps {
  readonly temporalData: TemporalDataResponse | null;
  readonly matrix: ReadonlyArray<readonly number[]> | undefined;
  readonly activeImpactMatrix?: ReadonlyArray<readonly number[]>;
  readonly daysInMonths: readonly number[];
  readonly monthLabels: readonly string[];
  readonly hourLabels: readonly string[];
  readonly title: string;
  readonly unitLabel: string;
  readonly gradientId: string;
  readonly colorPalette: readonly string[];
  readonly mode: 'opportunity' | 'impact' | 'count';
  readonly scoreMatrix?: ReadonlyArray<readonly number[]>;
  readonly congestionMatrix?: ReadonlyArray<readonly number[]>;
  readonly normImpactMatrix?: ReadonlyArray<readonly number[]>;
  readonly rawCongestionMatrix?: ReadonlyArray<readonly number[]>;
  readonly impactPercentileMatrix?: ReadonlyArray<readonly number[]>;
  /** When set, cells satisfying the rule get a thick outline. */
  readonly highlightRule?: CellHighlightRule;
  readonly hoveredCoord: {
    readonly hourIdx: number;
    readonly monthIdx: number;
  } | null;
  readonly onCellHover: (cell: HeatmapCell) => void;
  readonly onCellLeave: () => void;
  /**
   * Draws light axes (an hour label every two hours, month initials) instead
   * of the full axes, for the small input charts.
   */
  readonly compactAxes?: boolean;
  readonly horizontalColorbar?: boolean;
  readonly gridHeight?: number;
}

export interface HeatmapCellRectsProps {
  readonly cells: readonly HeatmapCell[];
  readonly mode: 'opportunity' | 'impact' | 'count';
  readonly colorScale: (val: number) => string;
  readonly xScale: (monthStr: string) => number | undefined;
  readonly yScale: (hourStr: string) => number | undefined;
  readonly cellWidth: number;
  readonly cellHeight: number;
  readonly highlightRule?: CellHighlightRule;
  readonly onCellHover: (cell: HeatmapCell) => void;
  readonly onCellLeave: () => void;
}

export interface HeatmapXAxisAndTitleProps {
  readonly monthLabels: readonly string[];
  readonly xScale: (monthStr: string) => number | undefined;
  readonly cellWidth: number;
  readonly title: string;
  /** Height in SVG user units of the cell grid the axis sits under. */
  readonly gridHeight: number;
  /** Horizontal centre of the chart title, in grid coordinates. */
  readonly titleX: number;
}

export interface HeatmapCompactAxesProps {
  readonly monthLabels: readonly string[];
  readonly hourLabels: readonly string[];
  readonly xScale: (monthStr: string) => number | undefined;
  readonly yScale: (hourStr: string) => number | undefined;
  readonly cellWidth: number;
  readonly cellHeight: number;
  readonly gridHeight: number;
}

export interface HeatmapYAxisProps {
  readonly hourLabels: readonly string[];
  readonly yScale: (hourStr: string) => number | undefined;
  readonly cellHeight: number;
  /** Height in SVG user units of the cell grid the axis runs beside. */
  readonly gridHeight: number;
}

export interface HeatmapColorbarLegendProps {
  readonly gradientId: string;
  readonly unitLabel: string;
  readonly legendTicks: readonly number[];
  readonly legendScale: (tickVal: number) => number;
  readonly formatFn: (tickVal: number) => string;
}

export interface HeatmapGridScaleData {
  readonly xScale: (monthStr: string) => number | undefined;
  readonly yScale: (hourStr: string) => number | undefined;
  readonly cellWidth: number;
  readonly cellHeight: number;
}

export interface HeatmapComputedGridModel {
  readonly cells: readonly HeatmapCell[];
  readonly colorScale: (val: number) => string;
  readonly maxVal: number;
}

export interface HeatmapGridOverlaysProps {
  readonly outlinePath: string;
  readonly activeHoveredCell: HeatmapCell | undefined;
  readonly scales: HeatmapGridScaleData;
}

export interface HeatmapHoverTableProps {
  /** The hovered cell, or `null` to show the hover hint and placeholder dashes. */
  readonly hoveredCell: HoveredCellInfo | null;
  /** Active GWP horizon label (e.g. `GWP100`) for the CO₂e value. */
  readonly gwp: string;
}

export interface HeatmapHatchLegendProps {
  /** The slider rule whose left-out cells are hatched on this chart. */
  readonly rule: CellHighlightRule;
}
