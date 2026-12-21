import { fireEvent, render, screen } from '@testing-library/react';
import { createRef, useState } from 'react';
import { CollapsibleMetricsColumn } from './CollapsibleMetricsColumn';
import { getMetricsColumnCameraInset } from './utils/utils';

const ColumnHarness = ({ initiallyCollapsed = false }: { initiallyCollapsed?: boolean }) => {
  const [isCollapsed, setIsCollapsed] = useState(initiallyCollapsed);
  return (
    <CollapsibleMetricsColumn
      isCollapsed={isCollapsed}
      onToggleCollapsed={() => setIsCollapsed((collapsed) => !collapsed)}
    >
      <button type="button">Metric details</button>
    </CollapsibleMetricsColumn>
  );
};

describe('CollapsibleMetricsColumn', () => {
  it('starts expanded with its content reachable', () => {
    render(<ColumnHarness />);

    const toggle = screen.getByRole('button', { name: 'Hide metrics panel' });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(toggle).toHaveAttribute('aria-controls', 'regional-dashboard-metrics-column');
    const column = document.getElementById('regional-dashboard-metrics-column');
    expect(column).not.toHaveAttribute('inert');
    expect(screen.getByRole('button', { name: 'Metric details' })).toBeInTheDocument();
  });

  it('collapses and expands from the toggle, keeping its content mounted', () => {
    render(<ColumnHarness />);
    const content = screen.getByRole('button', { name: 'Metric details' });
    const column = document.getElementById('regional-dashboard-metrics-column');

    fireEvent.click(screen.getByRole('button', { name: 'Hide metrics panel' }));

    const showToggle = screen.getByRole('button', { name: 'Show metrics panel' });
    expect(showToggle).toHaveAttribute('aria-expanded', 'false');
    expect(column).toHaveAttribute('inert');
    // The same element, not a remount, so the panel's state survives.
    expect(column).toContainElement(content);

    fireEvent.click(showToggle);

    expect(screen.getByRole('button', { name: 'Hide metrics panel' })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
    expect(column).not.toHaveAttribute('inert');
    expect(column).toContainElement(content);
  });

  it('calls onToggleCollapsed once per click', () => {
    const onToggleCollapsed = vi.fn();
    render(
      <CollapsibleMetricsColumn isCollapsed onToggleCollapsed={onToggleCollapsed}>
        <div />
      </CollapsibleMetricsColumn>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Show metrics panel' }));

    expect(onToggleCollapsed).toHaveBeenCalledOnce();
  });

  it('forwards its ref to the column element', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <CollapsibleMetricsColumn ref={ref} isCollapsed={false} onToggleCollapsed={vi.fn()}>
        <div />
      </CollapsibleMetricsColumn>
    );

    expect(ref.current).toBe(document.getElementById('regional-dashboard-metrics-column'));
  });
});

describe('getMetricsColumnCameraInset', () => {
  it("is the column's right edge while expanded", () => {
    expect(getMetricsColumnCameraInset({ offsetLeft: 0, offsetWidth: 640 }, false)).toBe(640);
    expect(getMetricsColumnCameraInset({ offsetLeft: 12, offsetWidth: 640 }, false)).toBe(652);
  });

  it('is 0 while collapsed, opening the whole map to camera fits', () => {
    expect(getMetricsColumnCameraInset({ offsetLeft: 0, offsetWidth: 640 }, true)).toBe(0);
  });
});
