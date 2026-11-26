import { Box } from '@mui/material';
import React, { useState } from 'react';
import { NOT_AVAILABLE_LABEL } from '../../utils/metric_formatters/metric_formatters';
import './MetricsPanelWidgets.scss';
import { MetricValue } from './MetricValue';
import { YoYBadge } from './YoYBadge';
import { RankClickableBadge } from './RankClickableBadge';
import { CollapsedNationalGhgTile } from './CollapsedNationalGhgTile';
import { FirMoreMetricsSection } from './FirMoreMetricsSection';
import { ExpandedCountryMetricsCard } from './ExpandedCountryMetricsCard';
import type { HeroImpactCardProps } from './MetricsPanelWidgets.types';
import { hasDisplayValue } from './utils/utils';

export const HeroImpactCard: React.FC<HeroImpactCardProps> = ({
  title,
  isLoading = false,
  metrics,
  variant = 'country',
  onYoYClick,
  onAbsoluteRankClick,
  onPerCapitaRankClick,
  onNationalGhgRankClick,
  heroIcon,
  optionalMetrics,
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const {
    absoluteValue,
    absoluteYoY,
    absoluteRank,
    absoluteRankNum,
    nationalGhgComparison,
    totalCount,
  } = metrics;
  const isCountryVariant = variant === 'country';
  const hasAbsoluteRank =
    !isLoading && hasDisplayValue(absoluteRank) && Boolean(onAbsoluteRankClick);

  return (
    <Box className="mpw-hero-card">
      <span className="mpw-hero-card__title">{title}</span>

      <Box
        display="flex"
        alignItems="center"
        justifyContent="space-between"
        flexWrap="wrap"
        className={`mpw-hero-card__primary${isExpanded ? ' mpw-hero-card__primary--expanded' : ''}`}
      >
        <Box display="flex" alignItems="center" flexWrap="wrap" className="mpw-hero-card__metrics">
          <MetricValue value={absoluteValue} isLoading={isLoading} icon={heroIcon} size="20px" />
          {(absoluteYoY || hasAbsoluteRank) && (
            <Box
              display="flex"
              flexDirection="column"
              alignItems="flex-start"
              className="mpw-hero-card__badges"
            >
              {absoluteYoY && <YoYBadge yoy={absoluteYoY} onClick={onYoYClick} />}
              {!isLoading && hasDisplayValue(absoluteRank) && onAbsoluteRankClick && (
                <RankClickableBadge
                  text={absoluteRank}
                  rankNum={absoluteRankNum}
                  totalCount={totalCount}
                  onClick={onAbsoluteRankClick}
                  className="mpw-rank-badge--compact"
                />
              )}
            </Box>
          )}
        </Box>

        {isCountryVariant && !isExpanded && (
          <CollapsedNationalGhgTile
            nationalGhgComparison={nationalGhgComparison ?? NOT_AVAILABLE_LABEL}
            isLoading={isLoading}
            onExpand={() => {
              setIsExpanded(true);
            }}
          />
        )}
      </Box>

      {/* For individual FIR cards, render "More metrics" toggle */}
      {!isCountryVariant && optionalMetrics && (
        <FirMoreMetricsSection
          isExpanded={isExpanded}
          onToggle={() => {
            setIsExpanded((prev) => !prev);
          }}
          optionalMetrics={optionalMetrics}
        />
      )}

      {isCountryVariant && isExpanded && (
        <ExpandedCountryMetricsCard
          metrics={metrics}
          isLoading={isLoading}
          onCollapse={() => {
            setIsExpanded(false);
          }}
          onPerCapitaRankClick={onPerCapitaRankClick}
          onNationalGhgRankClick={onNationalGhgRankClick}
          optionalMetrics={optionalMetrics}
        />
      )}
    </Box>
  );
};
