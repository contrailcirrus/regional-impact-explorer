import { Flex } from 'antd';
import * as React from 'react';
import './CollapsedNationalGhgTile.scss';
import { FactoryIcon } from '../FactoryIcon/FactoryIcon';
import { MetricValue } from '../MetricValue/MetricValue';
import type { CollapsedNationalGhgTileProps } from '../MetricsPanelWidgets.types';

export const CollapsedNationalGhgTile: React.FC<CollapsedNationalGhgTileProps> = ({
  nationalGhgComparison,
  isLoading,
  onExpand,
}) => (
  <div className="mpw-national-ghg-collapsed-container">
    <div
      onClick={onExpand}
      className="mpw-national-ghg-collapsed"
      title="Expand more metrics"
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          onExpand();
        }
      }}
    >
      <div className="mpw-national-ghg-content">
        <Flex align="center" className="mpw-national-ghg-heading">
          <FactoryIcon />
          <span className="mpw-national-ghg-label">vs. National GHG</span>
        </Flex>
        <Flex align="baseline" className="mpw-national-ghg-value">
          <MetricValue value={nationalGhgComparison} isLoading={isLoading} size="14px" />
          {!isLoading && <span className="mpw-national-ghg-comparison-label">of national GHG</span>}
        </Flex>
      </div>
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="currentColor"
        className="mpw-national-ghg-chevron"
      >
        <path d="M7 10l5 5 5-5z" />
      </svg>
    </div>
  </div>
);
