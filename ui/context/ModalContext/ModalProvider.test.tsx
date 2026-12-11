import { fireEvent, render, screen } from '@testing-library/react';

import type { CountryRankingsModalRequest } from '../../components/Modals/CountryRankingsModal/CountryRankingsModal';
import type { YoYSeriesModalRequest } from '../../components/Modals/YoYSeriesModal/YoYSeriesModal';
import { useModal } from '../../hooks/useModal';
import { ModalProvider } from './ModalProvider';

vi.mock('../../components/Modals/CountryRankingsModal/CountryRankingsModal', () => ({
  CountryRankingsModal: ({
    metricTitle,
    onClose,
  }: {
    readonly metricTitle: string;
    readonly onClose: () => void;
  }) => (
    <div data-testid="rankings-popup">
      <span>{metricTitle}</span>
      <button type="button" onClick={onClose}>
        Close rankings
      </button>
    </div>
  ),
}));

vi.mock('../../components/YoYSeriesModal/YoYSeriesModal', () => ({
  YoYSeriesModal: ({
    metricTitle,
    onClose,
  }: {
    readonly metricTitle: string;
    readonly onClose: () => void;
  }) => (
    <div data-testid="yoy-series-popup">
      <span>{metricTitle}</span>
      <button type="button" onClick={onClose}>
        Close series
      </button>
    </div>
  ),
}));

const rankingsRequest: CountryRankingsModalRequest = {
  metricKey: 'metric',
  metricTitle: 'Rankings',
  selectedCountry: 'CH',
  year: 2025,
  onSelectCountry: vi.fn(),
};

const yoySeriesRequest: YoYSeriesModalRequest = {
  metricKey: 'metric',
  metricTitle: 'YoY series',
  year: 2025,
};

const ModalActions = () => {
  const { openRankings, openYoYSeries } = useModal();

  return (
    <>
      <button type="button" onClick={() => openRankings(rankingsRequest)}>
        Open rankings
      </button>
      <button type="button" onClick={() => openYoYSeries(yoySeriesRequest)}>
        Open series
      </button>
    </>
  );
};

const renderModalProvider = () =>
  render(
    <ModalProvider>
      <ModalActions />
    </ModalProvider>
  );

describe('ModalProvider', () => {
  it('opens and closes either modal', () => {
    renderModalProvider();

    fireEvent.click(screen.getByRole('button', { name: 'Open rankings' }));
    expect(screen.getByTestId('rankings-popup')).toHaveTextContent('Rankings');
    fireEvent.click(screen.getByRole('button', { name: 'Close rankings' }));
    expect(screen.queryByTestId('rankings-popup')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Open series' }));
    expect(screen.getByTestId('yoy-series-popup')).toHaveTextContent('YoY series');
    fireEvent.click(screen.getByRole('button', { name: 'Close series' }));
    expect(screen.queryByTestId('yoy-series-popup')).not.toBeInTheDocument();
  });

  it('replaces the active modal when another is opened', () => {
    renderModalProvider();

    fireEvent.click(screen.getByRole('button', { name: 'Open rankings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Open series' }));

    expect(screen.queryByTestId('rankings-popup')).not.toBeInTheDocument();
    expect(screen.getByTestId('yoy-series-popup')).toHaveTextContent('YoY series');
  });
});
