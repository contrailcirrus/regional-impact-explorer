import { render, screen } from '@testing-library/react';
import { HeatmapHatchLegend } from './HeatmapHatchLegend';

describe('HeatmapHatchLegend', () => {
  it('shows a hatched swatch with the limit the hatched hours fall outside', () => {
    const { container } = render(
      <HeatmapHatchLegend rule={{ source: 'rawCongestion', comparison: 'below', threshold: 0.7 }} />
    );

    expect(
      screen.getByText('Hatched: above your traffic limit (70% of busiest hour)')
    ).toBeInTheDocument();
    const patternId = container.querySelector('pattern')?.id;
    expect(patternId).toBeTruthy();
    expect(container.querySelector(`rect[fill="url(#${patternId})"]`)).not.toBeNull();
  });
});
