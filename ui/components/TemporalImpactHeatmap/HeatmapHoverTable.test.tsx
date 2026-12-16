import { render, screen, within } from '@testing-library/react';
import type { HoveredCellInfo } from '../../utils/temporal_heatmap_model/temporal_heatmap_model';
import { HeatmapHoverTable } from './HeatmapHoverTable';

const CELL: HoveredCellInfo = {
  month: 'Jul',
  hour: '14:00',
  hourIdx: 14,
  monthIdx: 6,
  dailyCo2e: 12.3,
  dailyFlightDistanceKm: 45_000,
  score: 0.819,
  congestion: 0.1,
  rawCongestion: 0.62,
  normImpact: 0.91,
};

function rowCells(label: string): string[] {
  const row = screen.getByRole('rowheader', { name: label }).closest('tr');
  if (!row) throw new Error(`No row for ${label}`);
  return within(row)
    .getAllByRole('cell')
    .map((cell) => cell.textContent ?? '');
}

describe('HeatmapHoverTable', () => {
  it('shows the hover hint and placeholder dashes when no cell is hovered', () => {
    render(<HeatmapHoverTable hoveredCell={null} gwp="GWP100" />);

    expect(screen.getByText(/Hover over a square/)).toBeInTheDocument();
    expect(rowCells('Warming')).toEqual(['–', '–']);
    expect(rowCells('Traffic')).toEqual(['–', '–']);
    expect(rowCells('Opportunity')).toEqual(['–', 'Warming × (1 − traffic)']);
  });

  it('shows scores, underlying values and the opportunity calculation for a hovered cell', () => {
    render(<HeatmapHoverTable hoveredCell={CELL} gwp="GWP100" />);

    expect(screen.getByText('Jul, 14:00')).toBeInTheDocument();
    expect(rowCells('Warming')).toEqual(['0.91', '12.3 t CO₂e (GWP100) per day from contrails']);
    expect(rowCells('Traffic')).toEqual([
      '0.10',
      `${(45_000).toLocaleString()} flight km per day (62% of busiest hour)`,
    ]);
    expect(rowCells('Opportunity')).toEqual(['0.82', '0.91 × (1 − 0.10)']);
  });

  it('keeps an explanation row under each chart row', () => {
    render(<HeatmapHoverTable hoveredCell={null} gwp="GWP100" />);

    const rows = screen.getAllByRole('row').map((row) => row.textContent ?? '');
    const after = (label: string) => rows[rows.findIndex((r) => r.startsWith(label)) + 1];
    expect(after('Warming')).toBe('Higher = more warming to avoid');
    expect(after('Traffic')).toBe('Higher = less room to reroute');
    expect(after('Opportunity')).toBe('Higher = better time to reroute');
  });
});
