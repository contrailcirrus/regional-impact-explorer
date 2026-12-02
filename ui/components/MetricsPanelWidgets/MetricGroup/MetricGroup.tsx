import { Flex } from 'antd';
import * as React from 'react';
import './MetricGroup.scss';
import { MetricValue } from '../MetricValue/MetricValue';
import { RankClickableBadge } from '../RankClickableBadge/RankClickableBadge';
import { hasDisplayValue } from '../utils/utils';

export interface MetricGroupItem {
  readonly id: string;
  readonly icon?: React.ReactNode;
  readonly label: React.ReactNode;
  readonly value?: React.ReactNode;
  readonly valueContent?: React.ReactNode;
  readonly isLoading?: boolean;
  readonly size?: string;
  readonly comparison?: React.ReactNode;
  readonly rank?: string;
  readonly rankNum?: number;
  readonly totalCount?: number;
  readonly onRankClick?: (event: React.MouseEvent<HTMLElement>) => void;
  readonly note?: React.ReactNode;
  readonly isExpanded?: boolean;
}

interface StaticMetricGroupProps {
  readonly metrics: readonly MetricGroupItem[];
  readonly variant?: 'static';
}

interface ExpandableMetricGroupProps {
  readonly metrics: readonly MetricGroupItem[];
  readonly variant: 'expandable';
  readonly isExpanded: boolean;
  readonly onToggle: () => void;
}

export type MetricGroupProps = StaticMetricGroupProps | ExpandableMetricGroupProps;

const MetricItem: React.FC<{ readonly metric: MetricGroupItem }> = ({ metric }) => {
  const {
    icon,
    label,
    value,
    valueContent,
    isExpanded = false,
    isLoading = false,
    size = '14.5px',
    comparison,
    rank,
    rankNum,
    totalCount,
    onRankClick,
    note,
  } = metric;

  return (
    <div className="mpw-metric-group__item">
      <Flex align="center" className="mpw-metric-group__heading">
        {icon}
        <span className="mpw-metric-group__label">{label}</span>
      </Flex>
      <Flex align="baseline" className="mpw-metric-group__value">
        {valueContent !== undefined ? (
          valueContent
        ) : (
          <>
            <MetricValue value={value} isLoading={isLoading} size={size} />
            {!isLoading && comparison && (
              <span className="mpw-metric-group__comparison">{comparison}</span>
            )}
          </>
        )}
      </Flex>
      {isExpanded && !isLoading && hasDisplayValue(rank) && (
        <RankClickableBadge
          text={rank}
          rankNum={rankNum}
          totalCount={totalCount}
          onClick={onRankClick}
        />
      )}
      {isExpanded && !isLoading && note && <span className="mpw-metric-group__note">({note})</span>}
    </div>
  );
};

export const MetricGroup: React.FC<MetricGroupProps> = (props) => {
  const { metrics } = props;
  if (metrics.length === 0) {
    return null;
  }

  const isExpandable = props.variant === 'expandable';
  const isExpanded = isExpandable && props.isExpanded;
  const visibleMetrics = isExpandable && !isExpanded ? metrics.slice(0, 1) : metrics;
  const metricItems = visibleMetrics.map((metric) => (
    <MetricItem key={metric.id} metric={{ isExpanded, ...metric }} />
  ));

  if (!isExpandable) {
    return <>{metricItems}</>;
  }

  return (
    <div
      className={`mpw-metric-group__panel${isExpanded ? ' mpw-metric-group__panel--expanded' : ' mpw-metric-group__panel--collapsed'}`}
      onClick={!isExpanded ? props.onToggle : undefined}
    >
      <div className="mpw-metric-group__grid">{metricItems}</div>
      {isExpanded && (
        <button
          onClick={props.onToggle}
          title={isExpanded ? 'Hide metrics' : 'Expand more metrics'}
          aria-label={isExpanded ? 'Hide metrics' : 'More metrics'}
          aria-expanded={isExpanded}
          className={`mpw-metric-group__toggle${
            isExpanded ? ' mpw-metric-group__toggle--expanded' : ''
          }`}
        >
          <span>Hide metrics</span>
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="currentColor"
            className={`mpw-metric-group__chevron${
              isExpanded ? ' mpw-metric-group__chevron--up' : ''
            }`}
          >
            <path d="M7 10l5 5 5-5z" />
          </svg>
        </button>
      )}
    </div>
  );
};
