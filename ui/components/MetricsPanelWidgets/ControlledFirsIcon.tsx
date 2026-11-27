import * as React from 'react';
import './MetricsPanelWidgets.scss';

export const ControlledFirsIcon: React.FC = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="var(--color-text-secondary)"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="mpw-metric-icon mpw-metric-icon--no-shrink"
  >
    <circle cx="12" cy="12" r="9" />
    <line x1="3" y1="12" x2="21" y2="12" />
    <ellipse cx="12" cy="12" rx="4.5" ry="9" />
  </svg>
);
