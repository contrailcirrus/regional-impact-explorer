import { fireEvent, render, screen } from '@testing-library/react';
import type { HeroScopeMetrics } from '../../utils/country_metadata';
import { HeroImpactCard, ModalShell, RankClickableBadge } from '.';

const sampleMetrics: HeroScopeMetrics = {
  absoluteValue: '12.3 Mt CO₂e',
  absoluteRank: '#4 / 195 countries',
  absoluteRankNum: 4,
  perCapitaValue: '1.4 t CO₂e',
  perCapitaRank: '#8 / 195 countries',
  perCapitaRankNum: 8,
  perCapitaVsWorldAvg: '2.1x world average',
  populationFormatted: '8.9M people',
  nationalGhgComparison: '3.2%',
  nationalGhgRank: '#6 / 195 countries',
  nationalGhgRankNum: 6,
  nationalGhgTotal: '42.0 Mt CO₂e',
  totalCount: 195,
};

describe('MetricsPanelWidgets render', () => {
  describe('HeroImpactCard', () => {
    it('shows a collapsed National GHG tile by default and expands on toggle', () => {
      const onNationalGhgRankClick = vi.fn();
      const { container } = render(
        <HeroImpactCard
          title="Above country"
          metrics={sampleMetrics}
          variant="country"
          onNationalGhgRankClick={onNationalGhgRankClick}
          optionalMetrics={[
            {
              id: 'mean-radiative-forcing',
              label: 'Contrail mean radiative forcing',
              value: '12.3 mW/m²',
            },
          ]}
        />
      );

      expect(screen.getByText('Above country')).toBeInTheDocument();
      expect(screen.getByText('vs. National GHG')).toBeInTheDocument();
      expect(screen.getByText('3.2%')).toBeInTheDocument();
      expect(screen.getByText('Per capita').closest('[aria-hidden="true"]')).toBeInTheDocument();
      expect(
        screen.getByText('Contrail mean radiative forcing').closest('[aria-hidden="true"]')
      ).toBeInTheDocument();
      expect(container.querySelector('.mpw-metric-group__expand-icon')).toBeInTheDocument();
      const nationalGhgRank = screen.getByText('#6 / 195 countries');

      fireEvent.click(screen.getByTitle('Expand more metrics'));

      expect(container.querySelector('.mpw-metric-group__expand-icon')).toBeNull();
      expect(screen.getByText('Per capita')).toBeInTheDocument();
      expect(screen.getByText('Contrail mean radiative forcing')).toBeInTheDocument();
      expect(screen.getByText('3.2%')).toBeInTheDocument();
      expect(screen.getByText('#6 / 195 countries')).toBe(nationalGhgRank);
      expect(screen.getByRole('button', { name: 'Hide metrics' })).toBeInTheDocument();
      expect(screen.queryByTitle('Expand more metrics')).not.toBeInTheDocument();
      fireEvent.click(screen.getByText('#6 / 195 countries'));
      expect(onNationalGhgRankClick).toHaveBeenCalledOnce();
      expect(screen.getByText('Per capita')).toBeInTheDocument();

      expect(screen.queryByTitle('Click to collapse')).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /vs\. National GHG/ })).not.toBeInTheDocument();
      fireEvent.click(screen.getByText('vs. National GHG'));
      expect(screen.getByText('Per capita')).toBeInTheDocument();
      const hideMetricsButton = screen.getByRole('button', { name: 'Hide metrics' });
      hideMetricsButton.focus();
      fireEvent.click(hideMetricsButton);
      expect(document.activeElement).toBe(hideMetricsButton);
      expect(hideMetricsButton.closest('[aria-hidden="true"]')).toBeNull();
      expect(screen.getByRole('button', { name: 'More metrics' })).toBe(hideMetricsButton);
      expect(screen.getByText('Per capita').closest('[aria-hidden="true"]')).toBeInTheDocument();
    });

    it('shows a More metrics toggle instead of a National GHG tile for FIRs', () => {
      render(
        <HeroImpactCard
          title="Total contrail warming impact"
          metrics={{
            absoluteValue: '5.0 Mt CO₂e',
            absoluteRank: '#2 / 298 global FIRs',
            absoluteRankNum: 2,
            totalCount: 298,
          }}
          variant="fir"
          optionalMetrics={[{ id: 'additional-fir-metric', label: 'Additional FIR metrics' }]}
        />
      );

      expect(screen.getByText('Total contrail warming impact')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'More metrics' })).toBeInTheDocument();
      expect(screen.queryByText('vs. National GHG')).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'More metrics' }));
      expect(screen.getByText('Additional FIR metrics')).toBeInTheDocument();
    });
  });

  describe('ModalShell', () => {
    it('renders nothing and registers no keydown listener when closed', () => {
      const onClose = vi.fn();
      const addEventListener = vi.spyOn(window, 'addEventListener');
      const { container } = render(
        <ModalShell
          isOpen={false}
          onClose={onClose}
          size="rankings"
          headerContent="Header title"
          children={null}
        />
      );

      expect(container).toBeEmptyDOMElement();
      expect(addEventListener).not.toHaveBeenCalledWith('keydown', expect.any(Function));
    });

    it('renders header content and the Ant Design close button', () => {
      const onClose = vi.fn();
      render(
        <ModalShell
          isOpen
          onClose={onClose}
          size="rankings"
          headerPadding="16px 20px 12px 20px"
          closeButtonVariant="transparent"
          closeButtonTitle="Close ranking window (Esc)"
          closeButtonAriaLabel="Close rankings"
          headerContent="Header title"
          headerControls={<span>Search bar slot</span>}
          footer={<span>Footer info slot</span>}
        >
          <span>Body content</span>
        </ModalShell>
      );

      expect(screen.getByText('Header title')).toBeInTheDocument();
      expect(screen.getByText('Search bar slot')).toBeInTheDocument();
      expect(screen.getByText('Body content')).toBeInTheDocument();
      expect(screen.getByText('Footer info slot')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Close rankings' })).toHaveAttribute(
        'title',
        'Close ranking window (Esc)'
      );
    });

    it('uses the selected size variant and centers the modal in its overlay', () => {
      const { container } = render(
        <ModalShell isOpen onClose={vi.fn()} size="rankings" headerContent="Header title">
          Body content
        </ModalShell>
      );

      expect(container.querySelector('.mpw-modal-overlay')).toHaveClass('mpw-modal-overlay');
      expect(container.querySelector('.mpw-modal-card')).toHaveClass('mpw-modal-card--rankings');
    });

    it('closes on backdrop click but not on card click', () => {
      const onClose = vi.fn();
      const { container } = render(
        <ModalShell isOpen onClose={onClose} size="series" headerContent="Header title">
          <span>Body content</span>
        </ModalShell>
      );
      const overlay = container.querySelector('.mpw-modal-overlay');
      const card = container.querySelector('.mpw-modal-card');

      expect(overlay).not.toBeNull();
      expect(card).not.toBeNull();
      fireEvent.click(card!);
      expect(onClose).not.toHaveBeenCalled();

      fireEvent.click(overlay!);
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('closes on Escape and unregisters the listener on unmount', () => {
      const onClose = vi.fn();
      const removeEventListener = vi.spyOn(window, 'removeEventListener');
      const { unmount } = render(
        <ModalShell isOpen onClose={onClose} size="series" headerContent="Header title">
          Body content
        </ModalShell>
      );

      fireEvent.keyDown(window, { key: 'Escape' });
      expect(onClose).toHaveBeenCalledExactlyOnceWith();

      unmount();
      expect(removeEventListener).toHaveBeenCalledWith('keydown', expect.any(Function));
    });
  });

  describe('RankClickableBadge', () => {
    it('styles top-25, unknown-total, and parsed-total ranks when totalCount is omitted', () => {
      const { rerender } = render(<RankClickableBadge text="(#5)" rankNum={5} />);
      expect(screen.getByTitle('Click to view full global ranking')).toHaveStyle({
        color: 'rgb(197, 34, 31)',
        backgroundColor: 'rgb(252, 232, 230)',
      });

      rerender(<RankClickableBadge text="(#40)" rankNum={40} />);
      expect(screen.getByTitle('Click to view full global ranking')).toHaveStyle({
        color: 'rgb(150, 150, 150)',
        backgroundColor: 'rgb(29, 29, 56)',
      });

      rerender(<RankClickableBadge text="(#170 / 177 countries)" rankNum={170} />);
      expect(screen.getByTitle('Click to view full global ranking')).toHaveStyle({
        color: 'rgb(19, 115, 51)',
        backgroundColor: 'rgb(230, 244, 234)',
      });
    });
  });
});
