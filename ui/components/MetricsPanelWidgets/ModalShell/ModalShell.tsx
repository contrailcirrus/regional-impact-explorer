import * as React from 'react';
import './ModalShell.scss';
import { ModalHeader } from '../ModalHeader/ModalHeader';
import type { ModalShellProps } from '../MetricsPanelWidgets.types';
import { useEscapeToClose } from '../utils/utils';

export const ModalShell: React.FC<ModalShellProps> = ({
  isOpen,
  onClose,
  size,
  headerContent,
  headerControls,
  footer,
  headerPadding = '14px 18px 12px 18px',
  closeButtonVariant = 'filled',
  closeButtonTitle = 'Close (Esc)',
  closeButtonAriaLabel = 'Close dialog',
  children,
}) => {
  useEscapeToClose(isOpen, onClose);
  if (!isOpen) return null;

  return (
    <div className="mpw-modal-overlay" onClick={onClose}>
      <div className="mpw-modal-backdrop" />
      <div
        onClick={(e) => {
          e.stopPropagation();
        }}
        className={`mpw-modal-card mpw-modal-card--${size}`}
      >
        <ModalHeader
          headerContent={headerContent}
          headerPadding={headerPadding}
          closeButtonVariant={closeButtonVariant}
          closeButtonTitle={closeButtonTitle}
          closeButtonAriaLabel={closeButtonAriaLabel}
          onClose={onClose}
        />
        {headerControls}
        {children}
        {footer}
      </div>
    </div>
  );
};
