import * as React from 'react';
import './MetricsPanelWidgets.scss';

export const OverflightIcon: React.FC = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="var(--color-text-secondary)"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="mpw-metric-icon"
  >
    <line x1="2" y1="18" x2="22" y2="18" strokeDasharray="3 3" />
    <line x1="3" y1="7" x2="20" y2="7" />
    <polyline points="15 3 20 7 15 11" />
  </svg>
);
