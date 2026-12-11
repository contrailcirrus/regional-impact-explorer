import { Flex } from 'antd';
import { CaretUpOutlined, ExpandAltOutlined } from '@ant-design/icons';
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

const MetricDetails: React.FC<{ readonly metric: MetricGroupItem }> = ({ metric }) => {
  const { isLoading = false, rank, rankNum, totalCount, onRankClick, note } = metric;

  if (isLoading) {
    return null;
  }

  return (
    <>
      {hasDisplayValue(rank) && (
        <RankClickableBadge
          text={rank}
          rankNum={rankNum}
          totalCount={totalCount}
          onClick={onRankClick}
        />
      )}
      {note && <span className="mpw-metric-group__note">({note})</span>}
    </>
  );
};

const MetricItem: React.FC<{
  readonly metric: MetricGroupItem;
  readonly showDetails?: boolean;
}> = ({ metric, showDetails = metric.isExpanded }) => {
  const {
    icon,
    label,
    value,
    valueContent,
    isLoading = false,
    size = '14.5px',
    comparison,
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
      {showDetails && <MetricDetails metric={metric} />}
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
  if (!isExpandable) {
    return (
      <>
        {metrics.map((metric) => (
          <MetricItem key={metric.id} metric={metric} />
        ))}
      </>
    );
  }

  const firstMetric = metrics[0];
  return (
    <div
      className={`mpw-metric-group__panel${isExpanded ? ' mpw-metric-group__panel--expanded' : ' mpw-metric-group__panel--collapsed'}`}
      onClick={!isExpanded ? props.onToggle : undefined}
    >
      <div className="mpw-metric-group__grid">
        <MetricItem metric={firstMetric} showDetails={false} />
        <div
          className={`mpw-metric-group__reveal${
            isExpanded ? ' mpw-metric-group__reveal--expanded' : ''
          }`}
          aria-hidden={!isExpanded}
          inert={!isExpanded}
        >
          <div className="mpw-metric-group__reveal-content">
            <MetricDetails metric={firstMetric} />
            {metrics.slice(1).map((metric) => (
              <MetricItem key={metric.id} metric={{ ...metric, isExpanded: true }} />
            ))}
          </div>
        </div>
        <button
          onClick={(event) => {
            event.stopPropagation();
            props.onToggle();
          }}
          title={isExpanded ? 'Hide metrics' : 'Expand more metrics'}
          aria-label={isExpanded ? 'Hide metrics' : 'More metrics'}
          aria-expanded={isExpanded}
          className="mpw-metric-group__toggle"
        >
          <span>{isExpanded ? 'Hide metrics' : 'More metrics'}</span>
          <CaretUpOutlined
            className={`mpw-metric-group__chevron${
              isExpanded ? '' : ' mpw-metric-group__chevron--down'
            }`}
          />
        </button>
      </div>
      {!isExpanded && (
        <ExpandAltOutlined aria-hidden="true" className="mpw-metric-group__expand-icon" />
      )}
    </div>
  );
};
