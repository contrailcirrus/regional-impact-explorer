import { Box } from '@mui/material';
import * as React from 'react';
import './MetricsPanelWidgets.scss';
import { FactoryIcon } from './FactoryIcon';
import { MetricValue } from './MetricValue';
import type { CollapsedNationalGhgTileProps } from './MetricsPanelWidgets.types';

export const CollapsedNationalGhgTile: React.FC<CollapsedNationalGhgTileProps> = ({
  nationalGhgComparison,
  isLoading,
  onExpand,
}) => (
  <Box className="mpw-national-ghg-collapsed-container">
    <Box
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
      <Box className="mpw-national-ghg-content">
        <Box display="flex" alignItems="center" className="mpw-national-ghg-heading">
          <FactoryIcon />
          <span className="mpw-national-ghg-label">vs. National GHG</span>
        </Box>
        <Box display="flex" alignItems="baseline" className="mpw-national-ghg-value">
          <MetricValue value={nationalGhgComparison} isLoading={isLoading} size="14px" />
          {!isLoading && <span className="mpw-national-ghg-comparison-label">of national GHG</span>}
        </Box>
      </Box>
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="currentColor"
        className="mpw-national-ghg-chevron"
      >
        <path d="M7 10l5 5 5-5z" />
      </svg>
    </Box>
  </Box>
);
