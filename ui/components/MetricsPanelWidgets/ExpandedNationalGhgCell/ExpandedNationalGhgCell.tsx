import { Flex } from 'antd';
import * as React from 'react';
import { NOT_AVAILABLE_LABEL } from '../../../utils/metric_formatters/metric_formatters';
import './ExpandedNationalGhgCell.scss';
import { FactoryIcon } from '../FactoryIcon/FactoryIcon';
import { MetricValue } from '../MetricValue/MetricValue';
import { RankClickableBadge } from '../RankClickableBadge/RankClickableBadge';
import type { ExpandedNationalGhgCellProps } from '../MetricsPanelWidgets.types';
import { hasDisplayValue } from '../utils/utils';

export const ExpandedNationalGhgCell: React.FC<ExpandedNationalGhgCellProps> = ({
  metrics,
  isLoading,
  onCollapse,
  onNationalGhgRankClick,
}) => {
  const {
    nationalGhgComparison,
    nationalGhgRank,
    nationalGhgRankNum,
    nationalGhgTotal,
    totalCount,
  } = metrics;
  return (
    <div
      onClick={onCollapse}
      className="mpw-expanded-cell mpw-expanded-cell--interactive"
      title="Click to collapse"
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          onCollapse();
        }
      }}
    >
      <Flex align="center" className="mpw-expanded-cell__heading">
        <FactoryIcon />
        <span className="mpw-expanded-cell__label">vs. National GHG</span>
      </Flex>
      <Flex align="baseline" className="mpw-expanded-cell__value">
        <MetricValue
          value={nationalGhgComparison ?? NOT_AVAILABLE_LABEL}
          isLoading={isLoading}
          size="14.5px"
        />
        {!isLoading && <span className="mpw-expanded-cell__comparison">of national GHG</span>}
      </Flex>
      {!isLoading && hasDisplayValue(nationalGhgRank) && onNationalGhgRankClick && (
        <RankClickableBadge
          text={nationalGhgRank}
          rankNum={nationalGhgRankNum}
          totalCount={totalCount}
          onClick={onNationalGhgRankClick}
        />
      )}
      {!isLoading && nationalGhgTotal && (
        <span className="mpw-expanded-cell__note">({nationalGhgTotal} national GHG)</span>
      )}
    </div>
  );
};
