/**
 * @fileoverview Legend entry explaining the hatching on an input heatmap:
 * which slider limit the hatched hours fall outside, at its current value.
 */

import * as React from 'react';
import {
  HATCH_PATTERN_SIZE,
  HATCH_STROKE_COLOR,
} from '../../utils/opportunity_scale/opportunity_scale';
import { formatHatchLegendText } from '../../utils/temporal_heatmap_model/temporal_heatmap_model';
import './HeatmapHatchLegend.scss';
import type { HeatmapHatchLegendProps } from './TemporalImpactHeatmap.types';

const SWATCH_SIZE = 12;

export const HeatmapHatchLegend = React.memo(({ rule }: HeatmapHatchLegendProps) => {
  const patternId = `hatch-legend-${React.useId().replace(/:/g, '')}`;
  return (
    <div className="temporal-heatmap__hatch-legend">
      <svg
        className="temporal-heatmap__hatch-legend-swatch"
        width={SWATCH_SIZE}
        height={SWATCH_SIZE}
        viewBox={`0 0 ${SWATCH_SIZE} ${SWATCH_SIZE}`}
        aria-hidden="true"
      >
        <defs>
          <pattern
            id={patternId}
            width={HATCH_PATTERN_SIZE}
            height={HATCH_PATTERN_SIZE}
            patternUnits="userSpaceOnUse"
          >
            <path
              d={`M0 ${HATCH_PATTERN_SIZE}L${HATCH_PATTERN_SIZE} 0`}
              fill="none"
              stroke={HATCH_STROKE_COLOR}
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width={SWATCH_SIZE} height={SWATCH_SIZE} fill="#ffffff" />
        <rect width={SWATCH_SIZE} height={SWATCH_SIZE} fill={`url(#${patternId})`} />
      </svg>
      <span>{formatHatchLegendText(rule)}</span>
    </div>
  );
});

HeatmapHatchLegend.displayName = 'HeatmapHatchLegend';
