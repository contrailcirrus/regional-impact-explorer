import type * as React from 'react';
import type { FirRecord, HeroScopeMetrics } from '../../utils/country_metadata';
import type { MetricGroupItem } from './MetricGroup/MetricGroup';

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
  readonly size: 'rankings' | 'series';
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

/** Props for `ImpactDetailsCard`. */
export interface ImpactDetailsCardProps {
  readonly isLoading?: boolean;
  readonly metrics: HeroScopeMetrics;
  readonly onDetailsToggle?: (expanded: boolean) => void;
  readonly onPerCapitaRankClick?: (event: React.MouseEvent<HTMLElement>) => void;
  readonly onNationalGhgRankClick?: (event: React.MouseEvent<HTMLElement>) => void;
  readonly optionalMetrics?: readonly MetricGroupItem[];
}

/** Minimal FIR record shape required by `computeFirIndex`. */
export interface FirIdentifiable {
  readonly firId?: string;
}
