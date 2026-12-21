import * as React from 'react';
import { YoYIndicator } from '../../../utils/metric_formatters/metric_formatters';
import './YoYBadge.scss';
import { PopupIcon } from '../PopupIcon/PopupIcon';

export const YoYBadge: React.FC<{
  readonly yoy: YoYIndicator;
  readonly onClick?: (event: React.MouseEvent<HTMLElement>) => void;
  readonly tooltip?: string;
  readonly style?: React.CSSProperties;
}> = ({ yoy, onClick, tooltip = 'Click to view historical multi-year trend', style }) => {
  const isClickable = Boolean(onClick);
  const bgColor =
    yoy.direction === 'up'
      ? '#fce8e6'
      : yoy.direction === 'down'
        ? '#e6f4ea'
        : 'var(--color-bg-secondary)';
  const hoverBgColor =
    yoy.direction === 'up'
      ? '#fad2cf'
      : yoy.direction === 'down'
        ? '#ceead6'
        : 'var(--color-palette-blue-dark-disabled)';

  return (
    <span
      onClick={onClick}
      title={isClickable ? tooltip : undefined}
      className="mpw-yoy-badge"
      style={{
        color: yoy.color,
        backgroundColor: bgColor,
        cursor: isClickable ? 'pointer' : 'default',
        ...style,
      }}
      onMouseEnter={(event) => {
        if (isClickable) {
          event.currentTarget.style.backgroundColor = hoverBgColor;
          event.currentTarget.style.textDecoration = 'underline';
        }
      }}
      onMouseLeave={(event) => {
        if (isClickable) {
          event.currentTarget.style.backgroundColor = bgColor;
          event.currentTarget.style.textDecoration = 'none';
        }
      }}
    >
      {yoy.text}
      {isClickable && <PopupIcon size={9.5} />}
    </span>
  );
};
