import * as React from 'react';
import './MetricsPanelWidgets.scss';

export const FactoryIcon: React.FC = () => (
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
    <path d="M2 22h20M4 22V10l6 4V10l6 4V7l4-3v14" />
    <circle cx="18" cy="2.5" r="1.5" fill="var(--color-text-secondary)" stroke="none" />
    <circle cx="14.5" cy="4" r="1.1" fill="var(--color-text-secondary)" stroke="none" />
  </svg>
);
