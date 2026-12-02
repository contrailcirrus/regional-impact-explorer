import { Flex } from 'antd';
import * as React from 'react';
import './MetricCell.scss';
import { MetricValue } from '../MetricValue/MetricValue';
import { RankClickableBadge } from '../RankClickableBadge/RankClickableBadge';
import { hasDisplayValue } from '../utils/utils';

export interface MetricCellProps {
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
  readonly onClick?: () => void;
  readonly title?: string;
  readonly collapsed?: boolean;
}

export const MetricCell: React.FC<MetricCellProps> = ({
  icon,
  label,
  value,
  valueContent,
  isLoading = false,
  size = '14.5px',
  comparison,
  rank,
  rankNum,
  totalCount,
  onRankClick,
  note,
  onClick,
  title,
  collapsed = false,
}) => {
  const cell = (
    <div
      onClick={onClick}
      className={`mpw-metric-cell${onClick ? ' mpw-metric-cell--interactive' : ''}${
        collapsed ? ' mpw-metric-cell--collapsed' : ''
      }`}
      title={title}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                onClick();
              }
            }
          : undefined
      }
    >
      <div className={collapsed ? 'mpw-metric-cell__content' : undefined}>
        <Flex align="center" className="mpw-metric-cell__heading">
          {icon}
          <span className="mpw-metric-cell__label">{label}</span>
        </Flex>
        <Flex align="baseline" className="mpw-metric-cell__value">
          {valueContent !== undefined ? (
            valueContent
          ) : (
            <>
              <MetricValue value={value} isLoading={isLoading} size={size} />
              {!isLoading && comparison && (
                <span className="mpw-metric-cell__comparison">{comparison}</span>
              )}
            </>
          )}
        </Flex>
        {!isLoading && hasDisplayValue(rank) && (
          <RankClickableBadge
            text={rank}
            rankNum={rankNum}
            totalCount={totalCount}
            onClick={onRankClick}
          />
        )}
        {!isLoading && note && <span className="mpw-metric-cell__note">({note})</span>}
      </div>
      {collapsed && (
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="currentColor"
          className="mpw-metric-cell__chevron"
        >
          <path d="M7 10l5 5 5-5z" />
        </svg>
      )}
    </div>
  );

  return collapsed ? <div className="mpw-metric-cell__collapsed-container">{cell}</div> : cell;
};
