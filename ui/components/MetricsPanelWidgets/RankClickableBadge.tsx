import { CircularProgress } from '@mui/material';
import * as React from 'react';
import { extractRankInfo } from '../../utils/metric_formatters/metric_formatters';
import './MetricsPanelWidgets.scss';
import { PopupIcon } from './PopupIcon';
import { parseRankWithZeroDenominator, getRankBadgeColors } from './MetricsPanelWidgets';

export const RankClickableBadge: React.FC<{
  readonly text: string;
  readonly rankNum?: number;
  readonly totalCount?: number;
  readonly onClick?: (event: React.MouseEvent<HTMLElement>) => void;
  readonly tooltip?: string;
  readonly className?: string;
  readonly style?: React.CSSProperties;
}> = ({
  text,
  rankNum,
  totalCount,
  onClick,
  tooltip = 'Click to view full global ranking',
  className,
  style,
}) => {
  const displayText = text.replace(/^\(/, '').replace(/\)$/, '').trim();
  const zeroDenomParts = parseRankWithZeroDenominator(displayText);
  const parsedRankInfo =
    rankNum == null || totalCount == null ? extractRankInfo(displayText) : null;
  const colors = getRankBadgeColors(
    rankNum ?? parsedRankInfo?.rankNum,
    totalCount ?? parsedRankInfo?.totalCount
  );

  return (
    <span
      onClick={(event) => {
        if (onClick) {
          event.stopPropagation();
          onClick(event);
        }
      }}
      title={tooltip}
      className={`mpw-rank-badge${className ? ` ${className}` : ''}`}
      style={{
        color: colors.color,
        backgroundColor: colors.bgColor,
        borderColor: colors.borderColor,
        cursor: onClick ? 'pointer' : 'default',
        ...style,
      }}
      onMouseEnter={(event) => {
        if (onClick) {
          event.currentTarget.style.backgroundColor = colors.hoverBgColor;
          event.currentTarget.style.textDecoration = 'underline';
        }
      }}
      onMouseLeave={(event) => {
        if (onClick) {
          event.currentTarget.style.backgroundColor = colors.bgColor;
          event.currentTarget.style.textDecoration = 'none';
        }
      }}
    >
      {zeroDenomParts ? (
        <>
          <span>{zeroDenomParts.prefix}</span>
          <CircularProgress
            size={9}
            thickness={5}
            aria-label="Loading rank denominator"
            className="mpw-inline-spinner"
          />
          <span>{zeroDenomParts.suffix}</span>
        </>
      ) : (
        displayText
      )}
      {onClick && <PopupIcon size={9.5} />}
    </span>
  );
};
