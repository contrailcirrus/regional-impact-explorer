import { Flex } from 'antd';
import React, { useMemo, useRef } from 'react';
import {
  buildSigmoidTrackGradient,
  clampSigmoidMidpoint,
} from '../../utils/opportunity_scale/opportunity_scale';
import { formatMidpointPercent } from '../../utils/temporal_heatmap_model/temporal_heatmap_model';
import './TemporalImpactHeatmap.scss';
import { SigmoidMidpointSliderProps } from './TemporalImpactHeatmap.types';

export const SigmoidMidpointSlider = React.memo(
  ({
    label,
    ariaLabel,
    midpoint,
    direction,
    band,
    onChange,
    onChangeComplete,
  }: SigmoidMidpointSliderProps) => {
    const clamped = clampSigmoidMidpoint(midpoint);
    const inputRef = useRef<HTMLInputElement | null>(null);
    const lastCommittedValueRef = useRef(clamped);
    const gradient = useMemo(
      () => buildSigmoidTrackGradient(clamped, direction, band),
      [clamped, direction, band]
    );
    const commitChange = () => {
      const next = clampSigmoidMidpoint(Number(inputRef.current?.value ?? clamped));
      if (next === lastCommittedValueRef.current) return;
      lastCommittedValueRef.current = next;
      onChangeComplete(next);
    };

    return (
      <div className="temporal-heatmap__slider">
        <div className="temporal-heatmap__slider-track">
          <div className="temporal-heatmap__slider-gradient" style={{ background: gradient }} />
          <div
            className="temporal-heatmap__slider-thumb"
            style={{ left: `calc(6px + ${clamped} * (100% - 12px))` }}
          />
          <input
            ref={inputRef}
            type="range"
            aria-label={ariaLabel}
            min={0}
            max={1}
            step={0.01}
            value={clamped}
            onChange={(event) => {
              onChange(clampSigmoidMidpoint(Number(event.target.value)));
            }}
            onPointerUp={commitChange}
            onBlur={commitChange}
            className="temporal-heatmap__slider-input"
          />
        </div>
        <Flex justify="space-between" align="baseline">
          <div className="temporal-heatmap__slider-label">{label}</div>
          <div className="temporal-heatmap__slider-value">{formatMidpointPercent(clamped)}</div>
        </Flex>
      </div>
    );
  }
);
