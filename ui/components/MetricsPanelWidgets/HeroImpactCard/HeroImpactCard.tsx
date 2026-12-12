import { Flex } from 'antd';
import React, { useState } from 'react';
import { NOT_AVAILABLE_LABEL } from '../../../utils/metric_formatters/metric_formatters';
import './HeroImpactCard.scss';
import { FactoryIcon } from '../FactoryIcon/FactoryIcon';
import { MetricGroup } from '../MetricGroup/MetricGroup';
import { MetricValue } from '../MetricValue/MetricValue';
import { PersonIcon } from '../PersonIcon/PersonIcon';
import { YoYBadge } from '../YoYBadge/YoYBadge';
import { RankClickableBadge } from '../RankClickableBadge/RankClickableBadge';
import { FirMoreMetricsSection } from '../FirMoreMetricsSection/FirMoreMetricsSection';
import type { HeroImpactCardProps } from '../MetricsPanelWidgets.types';
import type { MetricGroupItem } from '../MetricGroup/MetricGroup';
import { hasDisplayValue } from '../utils/utils';

export const HeroImpactCard: React.FC<HeroImpactCardProps> = ({
  title,
  isLoading = false,
  metrics,
  variant = 'country',
  onYoYClick,
  onDetailsToggle,
  onAbsoluteRankClick,
  onPerCapitaRankClick,
  onNationalGhgRankClick,
  heroIcon,
  optionalMetrics,
  optionalMetricsContent,
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const { absoluteValue, absoluteYoY, absoluteRank, absoluteRankNum, totalCount } = metrics;
  const countryMetrics: MetricGroupItem[] = [
    {
      id: 'national-ghg',
      icon: <FactoryIcon />,
      label: 'vs. National GHG',
      value: metrics.nationalGhgComparison ?? NOT_AVAILABLE_LABEL,
      isLoading,
      comparison: 'of national GHG',
      rank: metrics.nationalGhgRank,
      rankNum: metrics.nationalGhgRankNum,
      totalCount,
      onRankClick: onNationalGhgRankClick,
      note: metrics.nationalGhgTotal && `${metrics.nationalGhgTotal} national GHG`,
    },
    ...(metrics.perCapitaValue !== undefined
      ? [
          {
            id: 'per-capita',
            icon: <PersonIcon />,
            label: 'Per capita',
            value: metrics.perCapitaValue,
            isLoading,
            comparison: '/ person',
            rank: metrics.perCapitaRank,
            rankNum: metrics.perCapitaRankNum,
            totalCount,
            onRankClick: onPerCapitaRankClick,
            note: metrics.perCapitaVsWorldAvg || metrics.populationFormatted,
          },
        ]
      : []),
    ...(optionalMetrics ?? []),
  ];
  const isCountryVariant = variant === 'country';
  const hasAbsoluteRank =
    !isLoading && hasDisplayValue(absoluteRank) && Boolean(onAbsoluteRankClick);

  return (
    <div className="mpw-hero-card">
      <span className="mpw-hero-card__title">{title}</span>

      <Flex
        align={isCountryVariant ? 'flex-start' : 'center'}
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

        {isCountryVariant && (
          <MetricGroup
            variant="expandable"
            metrics={countryMetrics}
            isExpanded={isExpanded}
            onToggle={() => {
              const nextExpanded = !isExpanded;
              setIsExpanded(nextExpanded);
              onDetailsToggle?.(nextExpanded);
            }}
          />
        )}
      </Flex>

      {/* For individual FIR cards, render "More metrics" toggle */}
      {!isCountryVariant && (optionalMetrics?.length || optionalMetricsContent) && (
        <FirMoreMetricsSection
          isExpanded={isExpanded}
          onToggle={() => {
            const nextExpanded = !isExpanded;
            setIsExpanded(nextExpanded);
            onDetailsToggle?.(nextExpanded);
          }}
          optionalMetrics={
            <>
              {optionalMetrics && optionalMetrics.length > 0 && (
                <MetricGroup metrics={optionalMetrics} />
              )}
              {optionalMetricsContent}
            </>
          }
        />
      )}
    </div>
  );
};
