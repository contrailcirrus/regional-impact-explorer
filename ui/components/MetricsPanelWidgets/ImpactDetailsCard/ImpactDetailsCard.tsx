import React, { useState } from 'react';
import { NOT_AVAILABLE_LABEL } from '../../../utils/metric_formatters/metric_formatters';
import { FactoryIcon } from '../FactoryIcon/FactoryIcon';
import { MetricGroup } from '../MetricGroup/MetricGroup';
import type { MetricGroupItem } from '../MetricGroup/MetricGroup';
import { PersonIcon } from '../PersonIcon/PersonIcon';
import type { ImpactDetailsCardProps } from '../MetricsPanelWidgets.types';

/**
 * Expandable card of a country scope's comparison metrics: share of national
 * GHG emissions, per capita impact, and any extra metrics. The scope's total
 * impact is shown separately, in the `ImpactCallouts` row.
 */
export const ImpactDetailsCard: React.FC<ImpactDetailsCardProps> = ({
  isLoading = false,
  metrics,
  onDetailsToggle,
  onPerCapitaRankClick,
  onNationalGhgRankClick,
  optionalMetrics,
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const { totalCount } = metrics;
  const items: MetricGroupItem[] = [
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

  return (
    <MetricGroup
      variant="expandable"
      metrics={items}
      isExpanded={isExpanded}
      onToggle={() => {
        const nextExpanded = !isExpanded;
        setIsExpanded(nextExpanded);
        onDetailsToggle?.(nextExpanded);
      }}
    />
  );
};
