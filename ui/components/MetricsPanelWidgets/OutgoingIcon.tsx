import * as React from 'react';
import './MetricsPanelWidgets.scss';

export const OutgoingIcon: React.FC = () => (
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
    <line x1="2" y1="18" x2="22" y2="18" strokeDasharray="3 3" />
    <path d="M 5 18 V 11 A 5 5 0 0 1 10 6 H 19" />
    <polyline points="14 2 19 6 14 10" />
  </svg>
);
