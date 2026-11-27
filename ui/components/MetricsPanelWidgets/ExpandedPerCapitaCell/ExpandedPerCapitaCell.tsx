import { Flex } from 'antd';
import * as React from 'react';
import './ExpandedPerCapitaCell.scss';
import { PersonIcon } from '../PersonIcon/PersonIcon';
import { MetricValue } from '../MetricValue/MetricValue';
import { RankClickableBadge } from '../RankClickableBadge/RankClickableBadge';
import type { ExpandedPerCapitaCellProps } from '../MetricsPanelWidgets.types';
import { hasDisplayValue } from '../utils/utils';

export const ExpandedPerCapitaCell: React.FC<ExpandedPerCapitaCellProps> = ({
  metrics,
  isLoading,
  onPerCapitaRankClick,
}) => {
  const {
    perCapitaValue,
    perCapitaRank,
    perCapitaRankNum,
    perCapitaVsWorldAvg,
    populationFormatted,
    totalCount,
  } = metrics;
  if (perCapitaValue === undefined) {
    return null;
  }
  const subtitle = perCapitaVsWorldAvg || populationFormatted;
  return (
    <div className="mpw-expanded-cell">
      <Flex align="center" className="mpw-expanded-cell__heading">
        <PersonIcon />
        <span className="mpw-expanded-cell__label">Per capita</span>
      </Flex>
      <Flex align="baseline" className="mpw-expanded-cell__value">
        <MetricValue value={perCapitaValue} isLoading={isLoading} size="14.5px" />
        {!isLoading && <span className="mpw-expanded-cell__comparison">/ person</span>}
      </Flex>
      {!isLoading && hasDisplayValue(perCapitaRank) && onPerCapitaRankClick && (
        <RankClickableBadge
          text={perCapitaRank}
          rankNum={perCapitaRankNum}
          totalCount={totalCount}
          onClick={onPerCapitaRankClick}
        />
      )}
      {!isLoading && subtitle ? (
        <span className="mpw-expanded-cell__note">({subtitle})</span>
      ) : null}
    </div>
  );
};
