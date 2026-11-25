import type * as React from 'react';
import type { FirRecord, HeroScopeMetrics } from '../../utils/country_metadata';

/** Text, background, hover, and border colors for a rank badge. */
export interface RankBadgeColors {
  readonly color: string;
  readonly bgColor: string;
  readonly hoverBgColor: string;
  readonly borderColor: string;
}

/** Props for the shared `ModalShell` popup dialog container. */
export interface ModalShellProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly top: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
  readonly headerContent: React.ReactNode;
  readonly headerControls?: React.ReactNode;
  readonly footer?: React.ReactNode;
  readonly headerPadding?: string;
  readonly closeButtonVariant?: 'filled' | 'transparent';
  readonly closeButtonTitle?: string;
  readonly closeButtonAriaLabel?: string;
  readonly children: React.ReactNode;
}

/** Props for the responsive `FirChipSelector` bar. */
export interface FirChipSelectorProps {
  readonly records: readonly FirRecord[];
  readonly computedFirIdx: number;
  readonly activeFir: FirRecord;
  readonly onSelectFir?: (firId: string | null) => void;
  readonly onSelectIdx: (idx: number) => void;
}

/** Props for `HeroImpactCard`. */
export interface HeroImpactCardProps {
  readonly title: string;
  readonly isLoading?: boolean;
  readonly metrics: HeroScopeMetrics;
  /**
   * Card layout variant: `'country'` renders the compact/expandable National
   * GHG card; `'fir'` renders the bottom `'More metrics'` toggle button.
   */
  readonly variant?: 'country' | 'fir';
  readonly onYoYClick?: (event: React.MouseEvent<HTMLElement>) => void;
  readonly onAbsoluteRankClick?: (event: React.MouseEvent<HTMLElement>) => void;
  readonly onPerCapitaRankClick?: (event: React.MouseEvent<HTMLElement>) => void;
  readonly onNationalGhgRankClick?: (event: React.MouseEvent<HTMLElement>) => void;
  readonly heroIcon?: React.ReactNode;
  readonly optionalMetrics?: React.ReactNode;
}

export interface CollapsedNationalGhgTileProps {
  readonly nationalGhgComparison: string;
  readonly isLoading: boolean;
  readonly onExpand: () => void;
}

export interface FirMoreMetricsSectionProps {
  readonly isExpanded: boolean;
  readonly onToggle: () => void;
  readonly optionalMetrics: React.ReactNode;
}

export interface ExpandedNationalGhgCellProps {
  readonly metrics: HeroScopeMetrics;
  readonly isLoading: boolean;
  readonly onCollapse: () => void;
  readonly onNationalGhgRankClick?: (event: React.MouseEvent<HTMLElement>) => void;
}

export interface ExpandedPerCapitaCellProps {
  readonly metrics: HeroScopeMetrics;
  readonly isLoading: boolean;
  readonly onPerCapitaRankClick?: (event: React.MouseEvent<HTMLElement>) => void;
}

export interface ExpandedCountryMetricsCardProps {
  readonly metrics: HeroScopeMetrics;
  readonly isLoading: boolean;
  readonly onCollapse: () => void;
  readonly onPerCapitaRankClick?: (event: React.MouseEvent<HTMLElement>) => void;
  readonly onNationalGhgRankClick?: (event: React.MouseEvent<HTMLElement>) => void;
  readonly optionalMetrics?: React.ReactNode;
}

/** Minimal FIR record shape required by `computeFirIndex`. */
export interface FirIdentifiable {
  readonly firId?: string;
}
