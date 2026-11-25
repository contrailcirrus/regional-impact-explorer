import { Box } from '@mui/material';
import * as React from 'react';
import './MetricsPanelWidgets.scss';
import { ExpandedNationalGhgCell } from './ExpandedNationalGhgCell';
import { ExpandedPerCapitaCell } from './ExpandedPerCapitaCell';
import type { ExpandedCountryMetricsCardProps } from './MetricsPanelWidgets.types';

export const ExpandedCountryMetricsCard: React.FC<ExpandedCountryMetricsCardProps> = ({
  metrics,
  isLoading,
  onCollapse,
  onPerCapitaRankClick,
  onNationalGhgRankClick,
  optionalMetrics,
}) => (
  <Box className="mpw-expanded-country-card">
    <button
      onClick={(e) => {
        e.stopPropagation();
        onCollapse();
      }}
      title="Collapse metrics"
      aria-label="Collapse metrics"
      className="mpw-expanded-country-card__collapse"
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="currentColor"
        className="mpw-expanded-country-card__chevron"
      >
        <path d="M7 10l5 5 5-5z" />
      </svg>
    </button>

    <Box className="mpw-expanded-country-card__grid">
      <ExpandedNationalGhgCell
        metrics={metrics}
        isLoading={isLoading}
        onCollapse={onCollapse}
        onNationalGhgRankClick={onNationalGhgRankClick}
      />
      <ExpandedPerCapitaCell
        metrics={metrics}
        isLoading={isLoading}
        onPerCapitaRankClick={onPerCapitaRankClick}
      />
      {optionalMetrics}
    </Box>
  </Box>
);
