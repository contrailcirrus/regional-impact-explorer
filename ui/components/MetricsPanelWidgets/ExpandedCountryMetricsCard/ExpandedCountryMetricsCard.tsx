import * as React from 'react';
import './ExpandedCountryMetricsCard.scss';
import { NOT_AVAILABLE_LABEL } from '../../../utils/metric_formatters/metric_formatters';
import { FactoryIcon } from '../FactoryIcon/FactoryIcon';
import { MetricCell } from '../MetricCell/MetricCell';
import { PersonIcon } from '../PersonIcon/PersonIcon';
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
      <MetricCell
        icon={<FactoryIcon />}
        label="vs. National GHG"
        value={metrics.nationalGhgComparison ?? NOT_AVAILABLE_LABEL}
        isLoading={isLoading}
        comparison="of national GHG"
        rank={metrics.nationalGhgRank}
        rankNum={metrics.nationalGhgRankNum}
        totalCount={metrics.totalCount}
        onRankClick={onNationalGhgRankClick}
        note={metrics.nationalGhgTotal && `${metrics.nationalGhgTotal} national GHG`}
        onClick={onCollapse}
        title="Click to collapse"
      />
      {metrics.perCapitaValue !== undefined && (
        <MetricCell
          icon={<PersonIcon />}
          label="Per capita"
          value={metrics.perCapitaValue}
          isLoading={isLoading}
          comparison="/ person"
          rank={metrics.perCapitaRank}
          rankNum={metrics.perCapitaRankNum}
          totalCount={metrics.totalCount}
          onRankClick={onPerCapitaRankClick}
          note={metrics.perCapitaVsWorldAvg || metrics.populationFormatted}
        />
      )}
      {optionalMetrics}
    </div>
  </div>
);
