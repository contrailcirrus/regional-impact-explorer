import { Flex } from 'antd';
import * as React from 'react';
import './TimelineHeaderRow.scss';
import type { TimelineHeaderRowProps } from '../MapControlsOverlay.types';

export const TimelineHeaderRow: React.FC<TimelineHeaderRowProps> = (props) => {
  const { titleText, isBufferingSequence, isPlaying, onTogglePlaying } = props;
  const playTitle = isPlaying ? 'Pause timeline playback' : 'Resume timeline playback';
  return (
    <Flex align="center" justify="space-between" className="map-controls__timeline-header">
      <Flex align="center" className="map-controls__timeline-heading">
        <div className="map-controls__timeline-title">{titleText}</div>
        {isBufferingSequence && <span className="map-controls__buffering-badge">Buffering...</span>}
      </Flex>
      <Flex align="center" className="map-controls__timeline-actions">
        {!isBufferingSequence && (
          <button
            onClick={onTogglePlaying}
            className={`map-controls__play-pause${
              isPlaying ? ' map-controls__play-pause--playing' : ''
            }`}
            title={playTitle}
          >
            <span>{isPlaying ? '⏸' : '▶'}</span>
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
        )}
      </Flex>
    </Flex>
  );
};
