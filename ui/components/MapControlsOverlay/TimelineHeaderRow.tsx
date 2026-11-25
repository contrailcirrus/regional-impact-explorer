import { Box, Typography } from '@mui/material';
import * as React from 'react';
import './MapControlsOverlay.scss';
import type { TimelineHeaderRowProps } from './MapControlsOverlay.types';

export const TimelineHeaderRow: React.FC<TimelineHeaderRowProps> = (props) => {
  const { titleText, isBufferingSequence, isPlaying, onTogglePlaying } = props;
  const playTitle = isPlaying ? 'Pause timeline playback' : 'Resume timeline playback';
  return (
    <Box
      display="flex"
      alignItems="center"
      justifyContent="space-between"
      className="map-controls__timeline-header"
    >
      <Box display="flex" alignItems="center" className="map-controls__timeline-heading">
        <Typography className="map-controls__timeline-title">{titleText}</Typography>
        {isBufferingSequence && <span className="map-controls__buffering-badge">Buffering...</span>}
      </Box>
      <Box display="flex" alignItems="center" className="map-controls__timeline-actions">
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
      </Box>
    </Box>
  );
};
