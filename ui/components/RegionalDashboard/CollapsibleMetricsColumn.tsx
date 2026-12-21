import { LeftOutlined, RightOutlined } from '@ant-design/icons';
import type { ReactNode, Ref } from 'react';

const METRICS_COLUMN_ID = 'regional-dashboard-metrics-column';

interface CollapsibleMetricsColumnProps {
  readonly isCollapsed: boolean;
  readonly onToggleCollapsed: () => void;
  readonly ref?: Ref<HTMLDivElement>;
  readonly children: ReactNode;
}

/**
 * The dashboard's left metrics column, plus the tab on its edge that collapses
 * and expands it.
 *
 * A collapsed column stays mounted, keeping its content's state and scroll
 * position, and is made inert so keyboard focus skips it. The parent sets the
 * `regional-dashboard__main--metrics-collapsed` class that slides it away.
 */
export const CollapsibleMetricsColumn = ({
  isCollapsed,
  onToggleCollapsed,
  ref,
  children,
}: CollapsibleMetricsColumnProps) => {
  const toggleLabel = isCollapsed ? 'Show metrics panel' : 'Hide metrics panel';
  return (
    <>
      <div
        id={METRICS_COLUMN_ID}
        className="regional-dashboard__metrics-column"
        ref={ref}
        inert={isCollapsed}
      >
        {children}
      </div>

      <button
        type="button"
        className="regional-dashboard__metrics-toggle"
        aria-controls={METRICS_COLUMN_ID}
        aria-expanded={!isCollapsed}
        aria-label={toggleLabel}
        title={toggleLabel}
        onClick={onToggleCollapsed}
      >
        {isCollapsed ? <RightOutlined /> : <LeftOutlined />}
      </button>
    </>
  );
};
