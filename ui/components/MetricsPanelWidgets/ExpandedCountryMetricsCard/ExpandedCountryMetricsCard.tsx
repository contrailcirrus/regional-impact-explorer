import * as React from 'react';
import './ExpandedCountryMetricsCard.scss';
import { ExpandedNationalGhgCell } from '../ExpandedNationalGhgCell/ExpandedNationalGhgCell';
import { ExpandedPerCapitaCell } from '../ExpandedPerCapitaCell/ExpandedPerCapitaCell';
import type { ExpandedCountryMetricsCardProps } from '../MetricsPanelWidgets.types';

export const ExpandedCountryMetricsCard: React.FC<ExpandedCountryMetricsCardProps> = ({
  metrics,
  isLoading,
  onCollapse,
  onPerCapitaRankClick,
  onNationalGhgRankClick,
  optionalMetrics,
}) => (
  <div className="mpw-expanded-country-card">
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

    <div className="mpw-expanded-country-card__grid">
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
    </div>
  </div>
);
