import { Button } from 'antd';
import { Box } from '@mui/material';
import * as React from 'react';
import './MetricsPanelWidgets.scss';

export const ModalHeader: React.FC<{
  readonly headerContent: React.ReactNode;
  readonly headerPadding: string;
  readonly closeButtonVariant: 'filled' | 'transparent';
  readonly closeButtonTitle: string;
  readonly closeButtonAriaLabel: string;
  readonly onClose: () => void;
}> = ({
  headerContent,
  headerPadding,
  closeButtonVariant,
  closeButtonTitle,
  closeButtonAriaLabel,
  onClose,
}) => {
  const isTransparent = closeButtonVariant === 'transparent';
  const iconSize = isTransparent ? 20 : 18;
  return (
    <Box className="mpw-modal-header" style={{ padding: headerPadding }}>
      <Box className="mpw-modal-header-content">{headerContent}</Box>
      <Button
        onClick={onClose}
        color="default"
        shape="circle"
        size="small"
        variant={isTransparent ? 'text' : 'filled'}
        title={closeButtonTitle}
        aria-label={closeButtonAriaLabel}
      >
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="currentColor">
          <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
        </svg>
      </Button>
    </Box>
  );
};
