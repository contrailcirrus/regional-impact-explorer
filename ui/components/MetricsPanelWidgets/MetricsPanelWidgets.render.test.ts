import { installBrowserGlobalStubs, restoreBrowserGlobals } from '../../tests/test_browser_globals';

// Load browser global stubs above before importing modules under test.
import 'jasmine';
import { HeroScopeMetrics } from '../../utils/country_metadata';
import { HeroImpactCard, ModalShell, RankClickableBadge } from './MetricsPanelWidgets';

let mockUseStateValue = false;
const effectCleanups: Array<() => void> = [];
const windowKeydownListeners = new Set<(e: KeyboardEvent) => void>();
const globalEnv = globalThis as unknown as Record<string, unknown>;

function configureWidgetTestGlobals(): void {
  installBrowserGlobalStubs({ react: true, antd: true });
  globalEnv['addEventListener'] = (type: string, cb: (e: KeyboardEvent) => void) => {
    if (type === 'keydown') {
      windowKeydownListeners.add(cb);
    }
  };
  globalEnv['removeEventListener'] = (type: string, cb: (e: KeyboardEvent) => void) => {
    if (type === 'keydown') {
      windowKeydownListeners.delete(cb);
    }
  };
  Object.assign(globalEnv['React'] as Record<string, unknown>, {
    Component: class {},
    Fragment: 'React.Fragment',
    createElement: (type: unknown, props: object | null, ...children: unknown[]): unknown => {
      const mergedProps = { ...(props ?? {}), children };
      if (typeof type === 'function') {
        return (type as (p: object) => unknown)(mergedProps);
      }
      return { type, props: mergedProps };
    },
    useEffect: (effect: () => void | (() => void)) => {
      const cleanup = effect();
      if (typeof cleanup === 'function') {
        effectCleanups.push(cleanup);
      }
    },
    useState: (initial: boolean | (() => boolean)) => [
      mockUseStateValue !== false
        ? mockUseStateValue
        : typeof initial === 'function'
          ? initial()
          : initial,
      (next: boolean | ((prev: boolean) => boolean)) => {
        mockUseStateValue = typeof next === 'function' ? next(mockUseStateValue) : next;
      },
    ],
  });
}

describe('MetricsPanelWidgets render', () => {
  beforeAll(() => {
    configureWidgetTestGlobals();
  });

  afterAll(() => {
    restoreBrowserGlobals();
  });

  afterEach(() => {
    mockUseStateValue = false;
    while (effectCleanups.length > 0) {
      effectCleanups.pop()?.();
    }
    windowKeydownListeners.clear();
  });

  describe('HeroImpactCard', () => {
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

    it('renders country variant with collapsed National GHG tile by default and expands on state toggle', () => {
      const collapsedTree = HeroImpactCard({
        title: 'Above country',
        metrics: sampleMetrics,
        variant: 'country',
      });
      const collapsedJson = JSON.stringify(collapsedTree);
      expect(collapsedJson).toContain('Above country');
      expect(collapsedJson).toContain('Expand more metrics');
      expect(collapsedJson).not.toContain('Per capita');
      expect(collapsedJson).not.toContain('More metrics');

      mockUseStateValue = true;
      const expandedTree = HeroImpactCard({
        title: 'Above country',
        metrics: sampleMetrics,
        variant: 'country',
      });
      const expandedJson = JSON.stringify(expandedTree);
      expect(expandedJson).toContain('Collapse metrics');
      expect(expandedJson).toContain('Per capita');
      expect(expandedJson).not.toContain('Expand more metrics');
    });

    it('renders fir variant with More metrics toggle instead of National GHG tile', () => {
      const firTree = HeroImpactCard({
        title: 'Total contrail warming impact',
        metrics: {
          absoluteValue: '5.0 Mt CO₂e',
          absoluteRank: '#2 / 298 global FIRs',
          absoluteRankNum: 2,
          totalCount: 298,
        },
        variant: 'fir',
        optionalMetrics: 'extra-fir-metrics',
      });
      const firJson = JSON.stringify(firTree);
      expect(firJson).toContain('Total contrail warming impact');
      expect(firJson).toContain('More metrics');
      expect(firJson).not.toContain('vs. National GHG');
      expect(firJson).not.toContain('Expand more metrics');
    });
  });

  describe('ModalShell', () => {
    it('returns null without registering keydown listeners when closed', () => {
      const onClose = jasmine.createSpy('onClose');
      const tree = ModalShell({
        isOpen: false,
        onClose,
        top: 20,
        left: 30,
        width: 460,
        height: 580,
        headerContent: 'Header title',
        children: 'Body content',
      });
      expect(tree).toBeNull();
      expect(windowKeydownListeners.size).toBe(0);
    });

    it('renders the header content and configures the Ant Design close button', () => {
      const onClose = jasmine.createSpy('onClose');
      const tree = ModalShell({
        isOpen: true,
        onClose,
        top: 40,
        left: 50,
        width: 460,
        height: 580,
        headerPadding: '16px 20px 12px 20px',
        closeButtonVariant: 'transparent',
        closeButtonTitle: 'Close ranking window (Esc)',
        closeButtonAriaLabel: 'Close rankings',
        headerContent: 'Header title',
        headerControls: 'Search bar slot',
        footer: 'Footer info slot',
        children: 'Body content',
      });
      const json = JSON.stringify(tree);
      expect(json).toContain('Header title');
      expect(json).toContain('Search bar slot');
      expect(json).toContain('Body content');
      expect(json).toContain('Footer info slot');
      expect(json).toContain('16px 20px 12px 20px');
      expect(json).toContain('Close rankings');
      expect(json).toContain('"width":20,"height":20');
      expect(json).toContain('"color":"default"');
      expect(json).toContain('"shape":"circle"');
      expect(json).toContain('"size":"small"');
      expect(json).toContain('"variant":"text"');
    });

    it('invokes onClose on backdrop click and stops propagation on card click', () => {
      const onClose = jasmine.createSpy('onClose');
      const tree = ModalShell({
        isOpen: true,
        onClose,
        top: 20,
        left: 30,
        width: 470,
        height: 280,
        headerContent: 'Header title',
        children: 'Body content',
      }) as unknown as {
        props: {
          onClick: () => void;
          children: Array<{
            props: { onClick?: (e: { stopPropagation: () => void }) => void };
          }>;
        };
      };

      const stopPropagation = jasmine.createSpy('stopPropagation');
      const cardNode = tree.props.children[1];
      cardNode.props.onClick?.({ stopPropagation });
      expect(stopPropagation).toHaveBeenCalledTimes(1);
      expect(onClose).not.toHaveBeenCalled();

      tree.props.onClick();
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('invokes onClose on Escape keydown and unregisters listener on cleanup', () => {
      const onClose = jasmine.createSpy('onClose');
      ModalShell({
        isOpen: true,
        onClose,
        top: 20,
        left: 30,
        width: 470,
        height: 280,
        headerContent: 'Header title',
        children: 'Body content',
      });
      expect(windowKeydownListeners.size).toBe(1);

      for (const listener of windowKeydownListeners) {
        listener({ key: 'Enter' } as KeyboardEvent);
      }
      expect(onClose).not.toHaveBeenCalled();

      for (const listener of windowKeydownListeners) {
        listener({ key: 'Escape' } as KeyboardEvent);
      }
      expect(onClose).toHaveBeenCalledTimes(1);

      while (effectCleanups.length > 0) {
        effectCleanups.pop()?.();
      }
      expect(windowKeydownListeners.size).toBe(0);
    });
  });

  describe('RankClickableBadge', () => {
    it('renders red top-25, neutral unknown-total, and green parsed-total badges when totalCount prop is omitted', () => {
      const topRankJson = JSON.stringify(
        RankClickableBadge({
          text: '(#5)',
          rankNum: 5,
        })
      );
      expect(topRankJson).toContain('"color":"#c5221f"');
      expect(topRankJson).toContain('"backgroundColor":"#fce8e6"');

      const nonTopRankJson = JSON.stringify(
        RankClickableBadge({
          text: '(#40)',
          rankNum: 40,
        })
      );
      expect(nonTopRankJson).toContain('"color":"#5f6368"');
      expect(nonTopRankJson).toContain('"backgroundColor":"#f1f3f4"');

      const bottomRankJson = JSON.stringify(
        RankClickableBadge({
          text: '(#170 / 177 countries)',
          rankNum: 170,
        })
      );
      expect(bottomRankJson).toContain('"color":"#137333"');
      expect(bottomRankJson).toContain('"backgroundColor":"#e6f4ea"');
    });
  });
});
