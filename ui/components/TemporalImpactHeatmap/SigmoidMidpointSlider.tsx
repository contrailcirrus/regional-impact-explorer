import { Box, Typography } from '@mui/material';
import React, { useMemo } from 'react';
import {
  buildSigmoidTrackGradient,
  clampSigmoidMidpoint,
} from '../../utils/opportunity_scale/opportunity_scale';
import { formatMidpointPercent } from '../../utils/temporal_heatmap_model/temporal_heatmap_model';
import './TemporalImpactHeatmap.scss';
import { SigmoidMidpointSliderProps } from './TemporalImpactHeatmap.types';
import { SLIDER_INSET_LEFT, SLIDER_TRACK_WIDTH } from './utils/utils';

export const SigmoidMidpointSlider = React.memo(
  ({ label, ariaLabel, midpoint, direction, band, onChange }: SigmoidMidpointSliderProps) => {
    const clamped = clampSigmoidMidpoint(midpoint);
    const gradient = useMemo(
      () => buildSigmoidTrackGradient(clamped, direction, band),
      [clamped, direction, band]
    );

    return (
      <Box
        className="temporal-heatmap__slider"
        style={{ marginLeft: SLIDER_INSET_LEFT, width: SLIDER_TRACK_WIDTH }}
      >
        <Box display="flex" justifyContent="space-between" alignItems="baseline">
          <Typography className="temporal-heatmap__slider-label">{label}</Typography>
          <Typography className="temporal-heatmap__slider-value">
            {formatMidpointPercent(clamped)}
          </Typography>
        </Box>
        <div className="temporal-heatmap__slider-track">
          <div className="temporal-heatmap__slider-gradient" style={{ background: gradient }} />
          <div
            className="temporal-heatmap__slider-thumb"
            style={{ left: `calc(6px + ${clamped} * (100% - 12px))` }}
          />
          <input
            type="range"
            aria-label={ariaLabel}
            min={0}
            max={1}
            step={0.01}
            value={clamped}
            onChange={(event) => {
              onChange(clampSigmoidMidpoint(Number(event.target.value)));
            }}
            className="temporal-heatmap__slider-input"
          />
        </div>
      </Box>
    );
  }
);
