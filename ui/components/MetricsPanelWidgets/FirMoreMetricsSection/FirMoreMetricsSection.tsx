import { Flex } from 'antd';
import * as React from 'react';
import './FirMoreMetricsSection.scss';
import type { FirMoreMetricsSectionProps } from '../MetricsPanelWidgets.types';

export const FirMoreMetricsSection: React.FC<FirMoreMetricsSectionProps> = ({
  isExpanded,
  onToggle,
  optionalMetrics,
}) => {
  const toggleLabel = isExpanded ? 'Hide more metrics' : 'More metrics';
  return (
    <>
      <div className={`mpw-more-metrics${isExpanded ? ' mpw-more-metrics--expanded' : ''}`}>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggle();
          }}
          title={toggleLabel}
          aria-label={toggleLabel}
          className="mpw-more-metrics__button"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="currentColor"
            className={`mpw-more-metrics__chevron${
              isExpanded ? ' mpw-more-metrics__chevron--expanded' : ''
            }`}
          >
            <path d="M7 10l5 5 5-5z" />
          </svg>
          <span>{toggleLabel}</span>
        </button>
      </div>
      {isExpanded && (
        <Flex wrap="wrap" className="mpw-optional-metrics">
          {optionalMetrics}
        </Flex>
      )}
    </>
  );
};
