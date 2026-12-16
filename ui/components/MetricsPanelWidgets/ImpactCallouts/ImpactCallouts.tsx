import { Spin } from 'antd';
import * as React from 'react';
import type { YoYIndicator } from '../../../utils/metric_formatters/metric_formatters';
import { RankClickableBadge } from '../RankClickableBadge/RankClickableBadge';
import { YoYBadge } from '../YoYBadge/YoYBadge';
import { hasDisplayValue, splitCalloutValue } from '../utils/utils';
import './ImpactCallouts.scss';

/** One headline number in an `ImpactCallouts` row. */
export interface ImpactCalloutItem {
  readonly id: string;
  /** Formatted value, such as `'10.3 Mt CO₂e'`; the unit is drawn smaller. */
  readonly value: string;
  /** What the number measures, such as `'Above country'`. */
  readonly label: React.ReactNode;
  /** Smaller second line under the label, such as the GWP horizon. */
  readonly sublabel?: React.ReactNode;
  readonly isLoading?: boolean;
  readonly yoy?: YoYIndicator;
  readonly onYoYClick?: (event: React.MouseEvent<HTMLElement>) => void;
  readonly rank?: string;
  readonly rankNum?: number;
  readonly totalCount?: number;
  readonly onRankClick?: (event: React.MouseEvent<HTMLElement>) => void;
}

/** Props for `ImpactCallouts`. */
export interface ImpactCalloutsProps {
  readonly items: readonly ImpactCalloutItem[];
  readonly ariaLabel?: string;
}

const Callout: React.FC<{ readonly item: ImpactCalloutItem }> = ({ item }) => {
  const { isLoading = false, yoy, onYoYClick, rank, rankNum, totalCount, onRankClick } = item;
  const [number, unit] = splitCalloutValue(item.value);
  const showRank = !isLoading && hasDisplayValue(rank);
  return (
    <div className="mpw-impact-callouts__item">
      <div className="mpw-impact-callouts__value">
        {isLoading ? (
          <Spin size="small" />
        ) : (
          <>
            <span className="mpw-impact-callouts__number">{number}</span>
            {unit && <span className="mpw-impact-callouts__unit"> {unit}</span>}
          </>
        )}
      </div>
      <div className="mpw-impact-callouts__label">{item.label}</div>
      {item.sublabel && <div className="mpw-impact-callouts__sublabel">{item.sublabel}</div>}
      {!isLoading && (yoy || showRank) && (
        <div className="mpw-impact-callouts__badges">
          {yoy && <YoYBadge yoy={yoy} onClick={onYoYClick} />}
          {showRank && (
            <RankClickableBadge
              text={rank}
              rankNum={rankNum}
              totalCount={totalCount}
              onClick={onRankClick}
              className="mpw-rank-badge--compact"
            />
          )}
        </div>
      )}
    </div>
  );
};

/**
 * A row of large headline numbers separated by vertical rules, matching the
 * summary callouts of the contrails.org Impact Explorer.
 */
export const ImpactCallouts: React.FC<ImpactCalloutsProps> = ({ items, ariaLabel }) => (
  <section className="mpw-impact-callouts" aria-label={ariaLabel}>
    {items.map((item) => (
      <Callout key={item.id} item={item} />
    ))}
  </section>
);
