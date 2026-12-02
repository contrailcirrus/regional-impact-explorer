import { Flex } from 'antd';
import React, { useState } from 'react';
import { NOT_AVAILABLE_LABEL } from '../../../utils/metric_formatters/metric_formatters';
import './HeroImpactCard.scss';
import { FactoryIcon } from '../FactoryIcon/FactoryIcon';
import { MetricCell } from '../MetricCell/MetricCell';
import { MetricValue } from '../MetricValue/MetricValue';
import { YoYBadge } from '../YoYBadge/YoYBadge';
import { RankClickableBadge } from '../RankClickableBadge/RankClickableBadge';
import { FirMoreMetricsSection } from '../FirMoreMetricsSection/FirMoreMetricsSection';
import { ExpandedCountryMetricsCard } from '../ExpandedCountryMetricsCard/ExpandedCountryMetricsCard';
import type { HeroImpactCardProps } from '../MetricsPanelWidgets.types';
import { hasDisplayValue } from '../utils/utils';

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
    <div className="mpw-hero-card">
      <span className="mpw-hero-card__title">{title}</span>

      <Flex
        align="center"
        justify="space-between"
        wrap="wrap"
        className={`mpw-hero-card__primary${isExpanded ? ' mpw-hero-card__primary--expanded' : ''}`}
      >
        <div className="mpw-hero-card__metrics">
          <MetricValue value={absoluteValue} isLoading={isLoading} icon={heroIcon} size="20px" />
          {(absoluteYoY || hasAbsoluteRank) && (
            <Flex vertical align="flex-start" className="mpw-hero-card__badges">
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
            </Flex>
          )}
        </div>

        {isCountryVariant &&
          (isExpanded ? (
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
          ) : (
            <MetricCell
              collapsed
              icon={<FactoryIcon />}
              label="vs. National GHG"
              value={nationalGhgComparison ?? NOT_AVAILABLE_LABEL}
              isLoading={isLoading}
              comparison="of national GHG"
              title="Expand more metrics"
              onClick={() => {
                setIsExpanded(true);
              }}
            />
          ))}
      </Flex>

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
    </div>
  );
};
