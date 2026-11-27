import { Spin } from 'antd';
import { Box } from '@mui/material';
import * as React from 'react';
import './MetricsPanelWidgets.scss';

export const MetricValue: React.FC<{
  value: React.ReactNode;
  isLoading?: boolean;
  icon?: React.ReactNode;
  size?: string;
  style?: React.CSSProperties;
}> = ({ value, isLoading = false, icon, size = '18px', style }) => {
  if (isLoading || value == null) {
    return (
      <Box
        display="inline-flex"
        alignItems="center"
        className="mpw-metric-value-loading"
        style={style}
      >
        {icon}
        <Spin size="small" className="mpw-loading-spinner" />
        <span className="mpw-loading-label">Loading...</span>
      </Box>
    );
  }
  return (
    <span
      className={`mpw-metric-value${icon ? ' mpw-metric-value--with-icon' : ''}`}
      style={{ fontSize: size, ...style }}
    >
      {icon}
      {value}
    </span>
  );
};
