import { Flex, Spin } from 'antd';
import * as React from 'react';
import './GridLoadingOverlay.scss';
import type { GridLoadingOverlayProps } from '../MapControlsOverlay.types';

export const GridLoadingOverlay: React.FC<GridLoadingOverlayProps> = ({ gridLoadProgress }) => {
  const { loaded, total } = gridLoadProgress;
  const pct = total > 0 ? Math.min(100, Math.round((loaded / total) * 100)) : 0;
  return (
    <div
      className={`map-controls__grid-loading${
        total > 1 ? ' map-controls__grid-loading--multiple' : ''
      }`}
    >
      <Flex align="center" className="map-controls__grid-loading-message">
        <Spin size="medium" className="map-controls__grid-loading-spinner" />
        <div className="map-controls__grid-loading-label">Loading heatmap grid...</div>
      </Flex>
      {total > 1 && (
        <div className="map-controls__progress">
          <div className="map-controls__progress-track">
            <div
              className="map-controls__progress-bar"
              style={{
                width: `${pct}%`,
              }}
            />
          </div>
          <div className="map-controls__progress-text">
            {loaded} / {total} grids loaded
          </div>
        </div>
      )}
    </div>
  );
};
