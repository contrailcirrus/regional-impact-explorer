import * as React from 'react';
import {
  densityLegendTicks,
  formatDensityLegendTick,
  formatImpactLegendTick,
  impactLegendTicks,
} from '../../../utils/geo_raster/geo_raster_utils';
import './ColorbarAxisTicks.scss';
import type { ColorbarAxisTicksProps } from '../MapControlsOverlay.types';

export const ColorbarAxisTicks: React.FC<ColorbarAxisTicksProps> = (props) => {
  const { overlayMode, gridValueMax, activeResolutionScale, tonnesPerMj } = props;
  const isImpact = overlayMode === 'impact';
  const scale =
    Number.isFinite(activeResolutionScale) && activeResolutionScale > 0 ? activeResolutionScale : 1;
  const ticks = isImpact
    ? impactLegendTicks(gridValueMax, (tonnesPerMj ?? 1) / scale)
    : densityLegendTicks(gridValueMax, 1 / scale);
  const labels = ticks.map(({ refVal }, idx) => {
    if (isImpact) {
      return refVal === 0 ? '0' : formatImpactLegendTick(refVal, scale, tonnesPerMj);
    }
    return formatDensityLegendTick(refVal, scale, { isTop: idx === 0 });
  });
  const zeroClass = isImpact
    ? 'map-controls__colorbar-zero'
    : 'map-controls__colorbar-zero map-controls__colorbar-zero--density';
  return (
    <div className="map-controls__colorbar-ticks">
      {/* Invisible in-flow copy of the labels so the column is as wide as the longest one. */}
      <div className="map-controls__colorbar-ticks-sizer" aria-hidden="true">
        {labels.map((label, idx) => (
          <span key={idx}>{label}</span>
        ))}
      </div>
      {ticks.map(({ refVal, position }, idx) => (
        <span
          key={refVal}
          className={`map-controls__colorbar-tick${refVal === 0 ? ` ${zeroClass}` : ''}`}
          style={{ top: `${position * 100}%` }}
        >
          {labels[idx]}
        </span>
      ))}
    </div>
  );
};
