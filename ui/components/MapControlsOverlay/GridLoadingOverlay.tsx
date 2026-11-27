import { Spin } from 'antd';
import { Box, Typography } from '@mui/material';
import * as React from 'react';
import './MapControlsOverlay.scss';
import type { GridLoadingOverlayProps } from './MapControlsOverlay.types';

export const GridLoadingOverlay: React.FC<GridLoadingOverlayProps> = ({ gridLoadProgress }) => {
  const { loaded, total } = gridLoadProgress;
  const pct = total > 0 ? Math.min(100, Math.round((loaded / total) * 100)) : 0;
  return (
    <Box
      className={`map-controls__grid-loading${
        total > 1 ? ' map-controls__grid-loading--multiple' : ''
      }`}
    >
      <Box display="flex" alignItems="center" className="map-controls__grid-loading-message">
        <Spin size="medium" className="map-controls__grid-loading-spinner" />
        <Typography className="map-controls__grid-loading-label">
          Loading heatmap grid...
        </Typography>
      </Box>
      {total > 1 && (
        <Box className="map-controls__progress">
          <Box className="map-controls__progress-track">
            <Box
              className="map-controls__progress-bar"
              style={{
                width: `${pct}%`,
              }}
            />
          </Box>
          <Typography className="map-controls__progress-text">
            {loaded} / {total} grids loaded
          </Typography>
        </Box>
      )}
    </Box>
  );
};
