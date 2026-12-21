import type { TimeSeriesPoint } from '../../../../utils/country_metadata';

/**
 * Computed vertical axis bounds for a multi-year time series chart.
 */
export interface SeriesScale {
  readonly minVal: number;
  readonly yUpper: number;
}

/**
 * Returns whether a series point carries a finite numeric value. Missing
 * (`null`), `NaN`, and `±Infinity` values are all treated as "no data" so the
 * axis scale, the SVG path, and the header badge agree on which points exist.
 */
export function hasFiniteValue(
  point: TimeSeriesPoint
): point is TimeSeriesPoint & { readonly value: number } {
  return point.value != null && Number.isFinite(point.value);
}

/**
 * Computes the vertical axis lower bound (`minVal`, anchored at `<= 0` so
 * non-negative series always include the zero baseline) and upper bound
 * (`yUpper`, adding 15% headroom above the range, or `[0, 1]` when all points
 * are `0` or `[0, 115]` when `points` contains no finite values).
 */
export function computeSeriesScale(points: readonly TimeSeriesPoint[]): SeriesScale {
  let maxVal = 0;
  let minVal = 0;
  let hasAny = false;
  for (const point of points) {
    if (!hasFiniteValue(point)) continue;
    hasAny = true;
    if (point.value > maxVal) maxVal = point.value;
    if (point.value < minVal) minVal = point.value;
  }
  if (!hasAny) {
    maxVal = 100;
  }
  const rawRange = maxVal - minVal;
  const valRange = rawRange > 0 ? rawRange : 1;
  const yUpper = maxVal === 0 && minVal === 0 ? 1 : maxVal + valRange * 0.15;
  return { minVal, yUpper };
}

/** Layout inputs for mapping a point index to an SVG X coordinate. */
export interface SeriesXOptions {
  readonly idx: number;
  readonly total: number;
  readonly padLeft: number;
  readonly chartW: number;
}

/** Computes the horizontal SVG coordinate for point `idx` out of `total`. */
export function getSeriesX({ idx, total, padLeft, chartW }: SeriesXOptions): number {
  if (total <= 1) return padLeft + chartW / 2;
  return padLeft + (idx / (total - 1)) * chartW;
}

/** Layout and scale inputs for mapping a metric value to an SVG Y coordinate. */
export interface SeriesYOptions {
  readonly val: number | null;
  readonly minVal: number;
  readonly yUpper: number;
  readonly padTop: number;
  readonly chartH: number;
}

/** Computes the vertical SVG coordinate for `val` within `[minVal, yUpper]`. */
export function getSeriesY({ val, minVal, yUpper, padTop, chartH }: SeriesYOptions): number {
  if (val == null || !Number.isFinite(val)) return padTop + chartH;
  const denom = yUpper - minVal;
  const norm = denom > 0 ? (val - minVal) / denom : 0;
  return padTop + chartH - norm * chartH;
}

/**
 * Computes the percentage change from `points[idx - 1]` to `points[idx]`, or
 * returns `null` when the years are non-consecutive or either value is invalid.
 */
export function deriveYoYPercent(points: readonly TimeSeriesPoint[], idx: number): number | null {
  if (idx <= 0 || idx >= points.length) return null;
  const prevYear = points[idx - 1].year;
  const curYear = points[idx].year;
  if (Number.isFinite(prevYear) && Number.isFinite(curYear) && curYear - prevYear !== 1) {
    return null;
  }
  const prev = points[idx - 1].value;
  const cur = points[idx].value;
  if (prev == null || cur == null || prev === 0 || !Number.isFinite(prev) || !Number.isFinite(cur))
    return null;
  return ((cur - prev) / Math.abs(prev)) * 100;
}

/** Screen-space point and validity flag for building SVG series paths. */
export interface SeriesLinePoint {
  readonly x: number;
  readonly y: number;
  readonly hasVal: boolean;
}

/**
 * Builds SVG line (`pathD`) and area (`areaD`) path strings that break cleanly
 * across missing (`hasVal === false`) years.
 */
export function buildSeriesSvgPaths(
  linePoints: readonly SeriesLinePoint[],
  baselineY: number
): { readonly pathD: string; readonly areaD: string } {
  const pathParts: string[] = [];
  const areaRuns: SeriesLinePoint[][] = [];
  let currentRun: SeriesLinePoint[] = [];

  for (let i = 0; i < linePoints.length; i++) {
    const point = linePoints[i];
    if (point.hasVal) {
      const cmd = i === 0 || !linePoints[i - 1].hasVal ? 'M' : 'L';
      pathParts.push(`${cmd} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`);
      currentRun.push(point);
    } else if (currentRun.length > 0) {
      areaRuns.push(currentRun);
      currentRun = [];
    }
  }
  if (currentRun.length > 0) {
    areaRuns.push(currentRun);
  }

  const areaParts: string[] = [];
  for (const run of areaRuns) {
    if (run.length < 2) continue;
    const runLine = run
      .map((point, idx) => `${idx === 0 ? 'M' : 'L'} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
      .join(' ');
    areaParts.push(
      `${runLine} ` +
        `L ${run[run.length - 1].x.toFixed(1)} ${baselineY.toFixed(1)} ` +
        `L ${run[0].x.toFixed(1)} ${baselineY.toFixed(1)} Z`
    );
  }

  return {
    pathD: pathParts.join(' '),
    areaD: areaParts.join(' '),
  };
}
