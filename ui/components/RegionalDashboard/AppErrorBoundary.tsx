import { Box, Typography } from '@mui/material';
import * as React from 'react';
import './RegionalDashboard.scss';
import type { AppErrorBoundaryProps, AppErrorBoundaryState } from './RegionalDashboard.types';

export class AppErrorBoundary extends React.Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  /** Initializes the error boundary with no captured error. */
  constructor(props: AppErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  /**
   * Captures `error` in component state so the next render shows the fallback.
   */
  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return { hasError: true, error };
  }
  override componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('RegionalDashboard UI Error:', error, errorInfo);
  }
  override render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <Box padding="16px" margin="12px 0" className="regional-dashboard-error">
          <Typography variant="subtitle1" className="regional-dashboard-error__title">
            Error rendering metrics panel
          </Typography>
          <pre className="regional-dashboard-error__message">
            {this.state.error?.message || String(this.state.error)}
          </pre>
        </Box>
      );
    }
    return this.props.children;
  }
}
