import { Flex } from 'antd';
import * as React from 'react';
import './BoundaryLegendRow.scss';
import type { BoundaryLegendRowProps } from '../MapControlsOverlay.types';

export const BoundaryLegendRow: React.FC<BoundaryLegendRowProps> = ({ swatchClassName, label }) => (
  <Flex align="center" className="map-controls__boundary-row">
    <span className={swatchClassName} />
    <span className="map-controls__boundary-label">{label}</span>
  </Flex>
);
