/**
 * @fileoverview Reusable UI widgets, SVG icons, text-width measurement helpers,
 * and FIR selection helpers for the contrail metrics panel.
 */

import { Box, CircularProgress, IconButton } from '@mui/material';
import * as React from 'react';
import {
  CountryData,
  FirRecord,
  HeroScopeMetrics,
  setBoundedCacheEntry,
} from '../../utils/country_metadata';
import {
  extractRankInfo,
  FIR_TYPE_INTERNATIONAL,
  NOT_AVAILABLE_LABEL,
  YoYIndicator,
} from '../../utils/metric_formatters/metric_formatters';

import './MetricsPanelWidgets.scss';

/** Text, background, hover, and border colors for a rank badge. */
export interface RankBadgeColors {
  readonly color: string;
  readonly bgColor: string;
  readonly hoverBgColor: string;
  readonly borderColor: string;
}

const NEUTRAL_RANK_BADGE_COLORS: RankBadgeColors = {
  color: '#5f6368',
  bgColor: '#f1f3f4',
  hoverBgColor: '#e8eaed',
  borderColor: '#dadce0',
};

const RED_RANK_BADGE_COLORS: RankBadgeColors = {
  color: '#c5221f', // Red for top 25 high impact; needs no total
  bgColor: '#fce8e6',
  hoverBgColor: '#fad2cf',
  borderColor: '#fad2cf',
};

const GREEN_RANK_BADGE_COLORS: RankBadgeColors = {
  color: '#137333', // Green for bottom 25 low impact
  bgColor: '#e6f4ea',
  hoverBgColor: '#ceead6',
  borderColor: '#ceead6',
};

/**
 * Calculates UI color styling for ranking badges based on position and total
 * item count.
 *
 * Ranks 1-25 are red regardless of the total. The bottom-25 green band needs
 * a known positive total; without one (still loading, or the list failed to
 * load) every other rank is neutral grey, so no roster size is assumed.
 */
export function getRankBadgeColors(
  rankNum: number | null | undefined,
  totalCount?: number | null
): RankBadgeColors {
  if (rankNum == null || !Number.isFinite(rankNum) || rankNum < 1) {
    return NEUTRAL_RANK_BADGE_COLORS;
  }
  if (rankNum <= 25) {
    return RED_RANK_BADGE_COLORS;
  }
  if (totalCount == null || !Number.isFinite(totalCount) || totalCount <= 0) {
    return NEUTRAL_RANK_BADGE_COLORS;
  }
  if (rankNum >= Math.max(26, totalCount - 25 + 1)) {
    return GREEN_RANK_BADGE_COLORS;
  }
  return NEUTRAL_RANK_BADGE_COLORS;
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

function useEscapeToClose(isOpen: boolean, onClose: () => void): void {
  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);
}

const ModalHeader: React.FC<{
  readonly headerContent: React.ReactNode;
  readonly headerPadding: string;
  readonly closeButtonVariant: 'filled' | 'transparent';
  readonly closeButtonTitle: string;
  readonly closeButtonAriaLabel: string;
  readonly onClose: () => void;
}> = ({
  headerContent,
  headerPadding,
  closeButtonVariant,
  closeButtonTitle,
  closeButtonAriaLabel,
  onClose,
}) => {
  const isTransparent = closeButtonVariant === 'transparent';
  const iconSize = isTransparent ? 20 : 18;
  return (
    <Box className="mpw-modal-header" style={{ padding: headerPadding }}>
      <Box className="mpw-modal-header-content">{headerContent}</Box>
      <IconButton
        onClick={onClose}
        size="small"
        title={closeButtonTitle}
        aria-label={closeButtonAriaLabel}
        className={`mpw-close-button${isTransparent ? ' mpw-close-button--transparent' : ''}`}
      >
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="currentColor">
          <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
        </svg>
      </IconButton>
    </Box>
  );
};

/**
 * Shared floating modal dialog shell providing Escape-to-close keyboard
 * handling, a blurred click-to-dismiss backdrop, a positioned card frame, and a
 * header bar with a close button.
 */
export const ModalShell: React.FC<ModalShellProps> = ({
  isOpen,
  onClose,
  top,
  left,
  width,
  height,
  headerContent,
  headerControls,
  footer,
  headerPadding = '14px 18px 12px 18px',
  closeButtonVariant = 'filled',
  closeButtonTitle = 'Close (Esc)',
  closeButtonAriaLabel = 'Close dialog',
  children,
}) => {
  useEscapeToClose(isOpen, onClose);
  if (!isOpen) return null;

  return (
    <Box className="mpw-modal-overlay" onClick={onClose}>
      <Box className="mpw-modal-backdrop" />
      <div
        onClick={(e) => {
          e.stopPropagation();
        }}
        className="mpw-modal-card"
        style={{
          top: `${top}px`,
          left: `${left}px`,
          width: `${width}px`,
          height: `${height}px`,
        }}
      >
        <ModalHeader
          headerContent={headerContent}
          headerPadding={headerPadding}
          closeButtonVariant={closeButtonVariant}
          closeButtonTitle={closeButtonTitle}
          closeButtonAriaLabel={closeButtonAriaLabel}
          onClose={onClose}
        />
        {headerControls}
        {children}
        {footer}
      </div>
    </Box>
  );
};

let textMeasureCanvas: HTMLCanvasElement | null = null;
const TEXT_WIDTH_CACHE = new Map<string, number>();

/**
 * Returns a shared 2D canvas context for measuring text widths, or null in
 * non-DOM environments.
 */
function getTextMeasureContext(): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (!textMeasureCanvas) {
    textMeasureCanvas = document.createElement('canvas');
  }
  return textMeasureCanvas.getContext('2d');
}

/** Measures and caches the pixel width of `text` rendered in `font`. */
function measureTextWidth(text: string, font: string): number {
  const cacheKey = `${font}::${text}`;
  const cached = TEXT_WIDTH_CACHE.get(cacheKey);
  if (cached !== undefined) {
    return cached;
  }
  const ctx = getTextMeasureContext();
  const width = ctx ? ((ctx.font = font), ctx.measureText(text).width) : text.length * 7.5;
  setBoundedCacheEntry(TEXT_WIDTH_CACHE, cacheKey, width, 500);
  return width;
}

/**
 * Drops the cached measurement canvas and memoized text widths so each test
 * measures against the `document` it installs.
 * @visibleForTesting
 */
export function resetTextMeasureCacheForTesting(): void {
  textMeasureCanvas = null;
  TEXT_WIDTH_CACHE.clear();
}

/**
 * Computes the pixel width of a FIR selector chip based on its label text.
 * @visibleForTesting
 */
export function computeChipWidth(fir: FirRecord, index: number): number {
  const percentStr = fir.percentOfFirTotal ? ` (${fir.percentOfFirTotal})` : '';
  const displayName = `#${index + 1} ${fir.firName || fir.firIcao}` + percentStr;
  const textWidth = measureTextWidth(
    displayName,
    '600 12px Roboto, "Helvetica Neue", Arial, sans-serif'
  );
  return Math.ceil(textWidth * 1.05 + 38);
}

/**
 * Computes the pixel width of the FIR overflow dropdown button.
 * @visibleForTesting
 */
export function computeDropdownWidth(overflowCount: number, selectedLabel?: string): number {
  const label = selectedLabel || `(${overflowCount} more FIRs)`;
  const textWidth = measureTextWidth(label, '600 12px Roboto, "Helvetica Neue", Arial, sans-serif');
  return Math.ceil(textWidth * 1.05 + 66);
}

/**
 * Returns the hover modal explanation text for a FIR type ('domestic' vs
 * 'international').
 *
 * @visibleForTesting
 */
export function getFirTypeDescription(firType: string | undefined | null): string {
  return (firType ?? '').toLowerCase() === FIR_TYPE_INTERNATIONAL
    ? 'FIR over international waters.'
    : 'FIR over the country.';
}

/**
 * Badge displaying the FIR airspace type ('Domestic' or 'International') with a
 * hover tooltip.
 */
export const FirTypeLabelWithModal: React.FC<{ readonly firType: string }> = ({ firType }) => {
  const [isHovered, setIsHovered] = React.useState(false);
  const isInternational = firType.toLowerCase() === FIR_TYPE_INTERNATIONAL;
  const description = getFirTypeDescription(firType);

  return (
    <span
      className="mpw-fir-type"
      onMouseEnter={() => {
        setIsHovered(true);
      }}
      onMouseLeave={() => {
        setIsHovered(false);
      }}
      onFocus={() => {
        setIsHovered(true);
      }}
      onBlur={() => {
        setIsHovered(false);
      }}
    >
      <span
        tabIndex={0}
        aria-describedby={isHovered ? 'fir-type-info-modal' : undefined}
        className={`mpw-fir-type__label ${
          isInternational ? 'mpw-fir-type__label--international' : 'mpw-fir-type__label--domestic'
        }`}
      >
        {firType}
      </span>
      {isHovered && (
        <div id="fir-type-info-modal" role="tooltip" className="mpw-fir-type__tooltip">
          {description}
        </div>
      )}
    </span>
  );
};

/** Props for the responsive `FirChipSelector` bar. */
export interface FirChipSelectorProps {
  readonly records: readonly FirRecord[];
  readonly computedFirIdx: number;
  readonly activeFir: FirRecord;
  readonly onSelectFir?: (firId: string | null) => void;
  readonly onSelectIdx: (idx: number) => void;
}

/**
 * Responsive horizontal chip bar with overflow `<select>` dropdown for FIR
 * selection.
 */
export const FirChipSelector: React.FC<FirChipSelectorProps> = ({
  records,
  computedFirIdx,
  activeFir,
  onSelectFir,
  onSelectIdx,
}) => {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = React.useState<number>(0);

  React.useEffect(() => {
    if (!containerRef.current) return;
    const el = containerRef.current;
    setContainerWidth(el.clientWidth);

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerWidth(entry.contentRect.width);
      }
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
    };
  }, []);

  const totalRecords = records.length;
  const GAP = 8;

  const { visibleLimit, hasOverflow } = React.useMemo(() => {
    if (totalRecords <= 1) {
      return { visibleLimit: totalRecords, hasOverflow: false };
    }

    const availableWidth =
      containerWidth > 0
        ? containerWidth
        : typeof window !== 'undefined'
          ? Math.max(400, window.innerWidth * 0.55 - 60)
          : 650;
    const chipWidths = records.map((fir, idx) => computeChipWidth(fir, idx));
    const sumAllChips = chipWidths.reduce((sum, w) => sum + w, 0);
    const totalWidthAll = sumAllChips + (totalRecords - 1) * GAP;

    if (totalWidthAll <= availableWidth) {
      return { visibleLimit: totalRecords, hasOverflow: false };
    }

    let chipsWidth = sumAllChips;
    for (let k = totalRecords - 1; k >= 1; k--) {
      chipsWidth -= chipWidths[k];
      const overflowCount = totalRecords - k;

      if (overflowCount === 1 && totalWidthAll <= availableWidth + 24) {
        return { visibleLimit: totalRecords, hasOverflow: false };
      }

      const isOverflowSelected = computedFirIdx >= k;
      const selectedFir = isOverflowSelected ? records[computedFirIdx] : undefined;
      const selectedPercentStr = selectedFir?.percentOfFirTotal
        ? ` (${selectedFir.percentOfFirTotal})`
        : '';
      const selectedLabel = selectedFir
        ? `#${computedFirIdx + 1} ` +
          `${selectedFir.firName || selectedFir.firIcao}${selectedPercentStr}`
        : undefined;
      const dropdownWidth = computeDropdownWidth(overflowCount, selectedLabel);

      const neededWidth = chipsWidth + k * GAP + dropdownWidth;

      if (neededWidth <= availableWidth) {
        return { visibleLimit: k, hasOverflow: true };
      }
    }

    return { visibleLimit: 1, hasOverflow: totalRecords > 1 };
  }, [records, totalRecords, containerWidth, computedFirIdx]);

  const visibleFirs = records.slice(0, visibleLimit);
  const overflowFirs = hasOverflow ? records.slice(visibleLimit) : [];
  const isOverflowSelected = hasOverflow && computedFirIdx >= visibleLimit;
  const overflowCount = overflowFirs.length;

  return (
    <div ref={containerRef} className="mpw-fir-chip-list">
      {visibleFirs.map((fir, idx) => {
        const isSelected = idx === computedFirIdx;
        const isInt = fir.type === FIR_TYPE_INTERNATIONAL;
        const percentStr = fir.percentOfFirTotal ? ` (${fir.percentOfFirTotal})` : '';
        const firLabel = `#${idx + 1} ${fir.firName || fir.firIcao}`;
        const displayName = `${firLabel}${percentStr}`;
        return (
          <button
            key={fir.firId || `${fir.firIcao}_${fir.firName}_${idx}`}
            onClick={() => {
              onSelectIdx(idx);
              onSelectFir?.(fir.firId);
            }}
            title={displayName}
            className={`mpw-fir-chip${isSelected ? ' mpw-fir-chip--selected' : ''}${
              isInt ? ' mpw-fir-chip--international' : ' mpw-fir-chip--domestic'
            }`}
          >
            <span className="mpw-fir-chip__label">{firLabel}</span>
            {percentStr && <span className="mpw-fir-chip__percentage">{percentStr.trim()}</span>}
          </button>
        );
      })}

      {hasOverflow && (
        <div className="mpw-fir-overflow">
          <select
            value={isOverflowSelected ? String(computedFirIdx) : ''}
            onChange={(e) => {
              const idx = Number(e.target.value);
              if (!Number.isNaN(idx) && records[idx]) {
                onSelectIdx(idx);
                onSelectFir?.(records[idx].firId);
              }
            }}
            className={`mpw-fir-overflow__select${
              isOverflowSelected ? ' mpw-fir-overflow__select--selected' : ''
            }${
              activeFir.type === FIR_TYPE_INTERNATIONAL
                ? ' mpw-fir-overflow__select--international'
                : ' mpw-fir-overflow__select--domestic'
            }`}
          >
            <option value="" disabled>
              {`(${overflowCount} more FIRs)`}
            </option>
            {overflowFirs.map((fir, offset) => {
              const actualIdx = visibleLimit + offset;
              const percentStr = fir.percentOfFirTotal ? ` (${fir.percentOfFirTotal})` : '';
              return (
                <option
                  key={fir.firId || `${fir.firIcao}_${fir.firName}_${actualIdx}`}
                  value={String(actualIdx)}
                >
                  #{actualIdx + 1} {fir.firName || fir.firIcao}
                  {percentStr}
                </option>
              );
            })}
          </select>
          <span
            className={`mpw-fir-overflow__caret${
              isOverflowSelected ? ' mpw-fir-overflow__caret--selected' : ''
            }`}
          >
            ▼
          </span>
        </div>
      )}
    </div>
  );
};

/**
 * Renders a formatted metric value or an inline loading spinner when
 * `isLoading` is true.
 */
export const MetricValue: React.FC<{
  value: React.ReactNode;
  isLoading?: boolean;
  icon?: React.ReactNode;
  size?: string;
  style?: React.CSSProperties;
}> = ({ value, isLoading = false, icon, size = '18px', style }) => {
  if (isLoading || value == null) {
    return (
      <Box
        display="inline-flex"
        alignItems="center"
        className="mpw-metric-value-loading"
        style={style}
      >
        {icon}
        <CircularProgress size={14} className="mpw-loading-spinner" />
        <span className="mpw-loading-label">Loading...</span>
      </Box>
    );
  }
  return (
    <span
      className={`mpw-metric-value${icon ? ' mpw-metric-value--with-icon' : ''}`}
      style={{ fontSize: size, ...style }}
    >
      {icon}
      {value}
    </span>
  );
};

/** Person SVG icon for per-capita metrics. */
const PersonIcon: React.FC = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#5f6368"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="mpw-metric-icon"
  >
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);

/** Factory SVG icon for national GHG comparison metrics. */
const FactoryIcon: React.FC = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#5f6368"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="mpw-metric-icon"
  >
    <path d="M2 22h20M4 22V10l6 4V10l6 4V7l4-3v14" />
    <circle cx="18" cy="2.5" r="1.5" fill="#5f6368" stroke="none" />
    <circle cx="14.5" cy="4" r="1.1" fill="#5f6368" stroke="none" />
  </svg>
);

/** Renders a map-pin SVG icon for "Above country" metrics. */
export const AboveCountryIcon: React.FC = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#5f6368"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="mpw-metric-icon mpw-metric-icon--no-shrink"
  >
    <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7z" />
    <circle cx="12" cy="9" r="2.5" />
  </svg>
);

/** Departure arrow SVG icon for "Departing from country" metrics. */
export const OutgoingIcon: React.FC = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#5f6368"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="mpw-metric-icon mpw-metric-icon--no-shrink"
  >
    <line x1="2" y1="18" x2="22" y2="18" strokeDasharray="3 3" />
    <path d="M 5 18 V 11 A 5 5 0 0 1 10 6 H 19" />
    <polyline points="14 2 19 6 14 10" />
  </svg>
);

/** Globe SVG icon for "Controlled FIRs" metrics. */
export const ControlledFirsIcon: React.FC = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#5f6368"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="mpw-metric-icon mpw-metric-icon--no-shrink"
  >
    <circle cx="12" cy="12" r="9" />
    <line x1="3" y1="12" x2="21" y2="12" />
    <ellipse cx="12" cy="12" rx="4.5" ry="9" />
  </svg>
);

/** Overflight arrow SVG icon for overflight share metrics. */
export const OverflightIcon: React.FC = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#5f6368"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="mpw-metric-icon"
  >
    <line x1="2" y1="18" x2="22" y2="18" strokeDasharray="3 3" />
    <line x1="3" y1="7" x2="20" y2="7" />
    <polyline points="15 3 20 7 15 11" />
  </svg>
);

/** Sun/radiation SVG icon for radiative forcing metrics. */
export const RadiativeForcingIcon: React.FC = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#5f6368"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="mpw-metric-icon"
  >
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
  </svg>
);

/** External-link/popup SVG icon used inside clickable rank and YoY badges. */
export const PopupIcon: React.FC<{
  size?: number;
  style?: React.CSSProperties;
}> = ({ size = 10, style }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="mpw-popup-icon"
    style={style}
  >
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    <polyline points="15 3 21 3 21 9" />
    <line x1="10" y1="14" x2="21" y2="3" />
  </svg>
);

/**
 * Splits a formatted rank string whose denominator is 0 (e.g.,
 * "#12 / 0 global FIRs" or "#5 / 0 countries") into its prefix ("#12 / ")
 * and suffix (" global FIRs") so RankClickableBadge can render an inline
 * CircularProgress spinner in place of the 0 denominator while metadata is
 * loading.
 * @visibleForTesting
 */
export function parseRankWithZeroDenominator(
  displayText: string
): { readonly prefix: string; readonly suffix: string } | null {
  const match = displayText.match(/^(#?\d+\s*\/\s*)0(\b.*)$/);
  if (!match) {
    return null;
  }
  return {
    prefix: match[1],
    suffix: match[2],
  };
}

/**
 * Interactive rank badge that opens the global country or FIR rankings popup on
 * click. When `rankNum` or `totalCount` is omitted, falls back to parsing the
 * rank and denominator from `text`.
 */
export const RankClickableBadge: React.FC<{
  readonly text: string;
  readonly rankNum?: number;
  readonly totalCount?: number;
  readonly onClick?: (event: React.MouseEvent<HTMLElement>) => void;
  readonly tooltip?: string;
  readonly className?: string;
  readonly style?: React.CSSProperties;
}> = ({
  text,
  rankNum,
  totalCount,
  onClick,
  tooltip = 'Click to view full global ranking',
  className,
  style,
}) => {
  const displayText = text.replace(/^\(/, '').replace(/\)$/, '').trim();
  const zeroDenomParts = parseRankWithZeroDenominator(displayText);
  const parsedRankInfo =
    rankNum == null || totalCount == null ? extractRankInfo(displayText) : null;
  const colors = getRankBadgeColors(
    rankNum ?? parsedRankInfo?.rankNum,
    totalCount ?? parsedRankInfo?.totalCount
  );

  return (
    <span
      onClick={(event) => {
        if (onClick) {
          event.stopPropagation();
          onClick(event);
        }
      }}
      title={tooltip}
      className={`mpw-rank-badge${className ? ` ${className}` : ''}`}
      style={{
        color: colors.color,
        backgroundColor: colors.bgColor,
        borderColor: colors.borderColor,
        cursor: onClick ? 'pointer' : 'default',
        ...style,
      }}
      onMouseEnter={(event) => {
        if (onClick) {
          event.currentTarget.style.backgroundColor = colors.hoverBgColor;
          event.currentTarget.style.textDecoration = 'underline';
        }
      }}
      onMouseLeave={(event) => {
        if (onClick) {
          event.currentTarget.style.backgroundColor = colors.bgColor;
          event.currentTarget.style.textDecoration = 'none';
        }
      }}
    >
      {zeroDenomParts ? (
        <>
          <span>{zeroDenomParts.prefix}</span>
          <CircularProgress
            size={9}
            thickness={5}
            aria-label="Loading rank denominator"
            className="mpw-inline-spinner"
          />
          <span>{zeroDenomParts.suffix}</span>
        </>
      ) : (
        displayText
      )}
      {onClick && <PopupIcon size={9.5} />}
    </span>
  );
};

/**
 * Interactive Year-over-Year delta badge that opens the multi-year trend popup
 * on click.
 */
const YoYBadge: React.FC<{
  readonly yoy: YoYIndicator;
  readonly onClick?: (event: React.MouseEvent<HTMLElement>) => void;
  readonly tooltip?: string;
  readonly style?: React.CSSProperties;
}> = ({ yoy, onClick, tooltip = 'Click to view historical multi-year trend', style }) => {
  const isClickable = Boolean(onClick);
  const bgColor =
    yoy.direction === 'up' ? '#fce8e6' : yoy.direction === 'down' ? '#e6f4ea' : '#f1f3f4';
  const hoverBgColor =
    yoy.direction === 'up' ? '#fad2cf' : yoy.direction === 'down' ? '#ceead6' : '#e8eaed';

  return (
    <span
      onClick={onClick}
      title={isClickable ? tooltip : undefined}
      className="mpw-yoy-badge"
      style={{
        color: yoy.color,
        backgroundColor: bgColor,
        cursor: isClickable ? 'pointer' : 'default',
        ...style,
      }}
      onMouseEnter={(event) => {
        if (isClickable) {
          event.currentTarget.style.backgroundColor = hoverBgColor;
          event.currentTarget.style.textDecoration = 'underline';
        }
      }}
      onMouseLeave={(event) => {
        if (isClickable) {
          event.currentTarget.style.backgroundColor = bgColor;
          event.currentTarget.style.textDecoration = 'none';
        }
      }}
    >
      {yoy.text}
      {isClickable && <PopupIcon size={9.5} />}
    </span>
  );
};

/**
 * Returns true when `value` is a non-empty string other than
 * `NOT_AVAILABLE_LABEL`.
 */
export function hasDisplayValue(value: string | undefined): value is string {
  return Boolean(value && value !== NOT_AVAILABLE_LABEL);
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

interface CollapsedNationalGhgTileProps {
  readonly nationalGhgComparison: string;
  readonly isLoading: boolean;
  readonly onExpand: () => void;
}

const CollapsedNationalGhgTile: React.FC<CollapsedNationalGhgTileProps> = ({
  nationalGhgComparison,
  isLoading,
  onExpand,
}) => (
  <Box className="mpw-national-ghg-collapsed-container">
    <Box
      onClick={onExpand}
      className="mpw-national-ghg-collapsed"
      title="Expand more metrics"
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          onExpand();
        }
      }}
    >
      <Box className="mpw-national-ghg-content">
        <Box display="flex" alignItems="center" className="mpw-national-ghg-heading">
          <FactoryIcon />
          <span className="mpw-national-ghg-label">vs. National GHG</span>
        </Box>
        <Box display="flex" alignItems="baseline" className="mpw-national-ghg-value">
          <MetricValue value={nationalGhgComparison} isLoading={isLoading} size="14px" />
          {!isLoading && <span className="mpw-national-ghg-comparison-label">of national GHG</span>}
        </Box>
      </Box>
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="currentColor"
        className="mpw-national-ghg-chevron"
      >
        <path d="M7 10l5 5 5-5z" />
      </svg>
    </Box>
  </Box>
);

interface FirMoreMetricsSectionProps {
  readonly isExpanded: boolean;
  readonly onToggle: () => void;
  readonly optionalMetrics: React.ReactNode;
}

const FirMoreMetricsSection: React.FC<FirMoreMetricsSectionProps> = ({
  isExpanded,
  onToggle,
  optionalMetrics,
}) => {
  const toggleLabel = isExpanded ? 'Hide more metrics' : 'More metrics';
  return (
    <>
      <Box className={`mpw-more-metrics${isExpanded ? ' mpw-more-metrics--expanded' : ''}`}>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggle();
          }}
          title={toggleLabel}
          aria-label={toggleLabel}
          className="mpw-more-metrics__button"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="currentColor"
            className={`mpw-more-metrics__chevron${
              isExpanded ? ' mpw-more-metrics__chevron--expanded' : ''
            }`}
          >
            <path d="M7 10l5 5 5-5z" />
          </svg>
          <span>{toggleLabel}</span>
        </button>
      </Box>
      {isExpanded && (
        <Box display="flex" flexWrap="wrap" className="mpw-optional-metrics">
          {optionalMetrics}
        </Box>
      )}
    </>
  );
};

interface ExpandedNationalGhgCellProps {
  readonly metrics: HeroScopeMetrics;
  readonly isLoading: boolean;
  readonly onCollapse: () => void;
  readonly onNationalGhgRankClick?: (event: React.MouseEvent<HTMLElement>) => void;
}

const ExpandedNationalGhgCell: React.FC<ExpandedNationalGhgCellProps> = ({
  metrics,
  isLoading,
  onCollapse,
  onNationalGhgRankClick,
}) => {
  const {
    nationalGhgComparison,
    nationalGhgRank,
    nationalGhgRankNum,
    nationalGhgTotal,
    totalCount,
  } = metrics;
  return (
    <Box
      onClick={onCollapse}
      className="mpw-expanded-cell mpw-expanded-cell--interactive"
      title="Click to collapse"
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          onCollapse();
        }
      }}
    >
      <Box display="flex" alignItems="center" className="mpw-expanded-cell__heading">
        <FactoryIcon />
        <span className="mpw-expanded-cell__label">vs. National GHG</span>
      </Box>
      <Box display="flex" alignItems="baseline" className="mpw-expanded-cell__value">
        <MetricValue
          value={nationalGhgComparison ?? NOT_AVAILABLE_LABEL}
          isLoading={isLoading}
          size="14.5px"
        />
        {!isLoading && <span className="mpw-expanded-cell__comparison">of national GHG</span>}
      </Box>
      {!isLoading && hasDisplayValue(nationalGhgRank) && onNationalGhgRankClick && (
        <RankClickableBadge
          text={nationalGhgRank}
          rankNum={nationalGhgRankNum}
          totalCount={totalCount}
          onClick={onNationalGhgRankClick}
        />
      )}
      {!isLoading && nationalGhgTotal && (
        <span className="mpw-expanded-cell__note">({nationalGhgTotal} national GHG)</span>
      )}
    </Box>
  );
};

interface ExpandedPerCapitaCellProps {
  readonly metrics: HeroScopeMetrics;
  readonly isLoading: boolean;
  readonly onPerCapitaRankClick?: (event: React.MouseEvent<HTMLElement>) => void;
}

const ExpandedPerCapitaCell: React.FC<ExpandedPerCapitaCellProps> = ({
  metrics,
  isLoading,
  onPerCapitaRankClick,
}) => {
  const {
    perCapitaValue,
    perCapitaRank,
    perCapitaRankNum,
    perCapitaVsWorldAvg,
    populationFormatted,
    totalCount,
  } = metrics;
  if (perCapitaValue === undefined) {
    return null;
  }
  const subtitle = perCapitaVsWorldAvg || populationFormatted;
  return (
    <Box className="mpw-expanded-cell">
      <Box display="flex" alignItems="center" className="mpw-expanded-cell__heading">
        <PersonIcon />
        <span className="mpw-expanded-cell__label">Per capita</span>
      </Box>
      <Box display="flex" alignItems="baseline" className="mpw-expanded-cell__value">
        <MetricValue value={perCapitaValue} isLoading={isLoading} size="14.5px" />
        {!isLoading && <span className="mpw-expanded-cell__comparison">/ person</span>}
      </Box>
      {!isLoading && hasDisplayValue(perCapitaRank) && onPerCapitaRankClick && (
        <RankClickableBadge
          text={perCapitaRank}
          rankNum={perCapitaRankNum}
          totalCount={totalCount}
          onClick={onPerCapitaRankClick}
        />
      )}
      {!isLoading && subtitle ? (
        <span className="mpw-expanded-cell__note">({subtitle})</span>
      ) : null}
    </Box>
  );
};

interface ExpandedCountryMetricsCardProps {
  readonly metrics: HeroScopeMetrics;
  readonly isLoading: boolean;
  readonly onCollapse: () => void;
  readonly onPerCapitaRankClick?: (event: React.MouseEvent<HTMLElement>) => void;
  readonly onNationalGhgRankClick?: (event: React.MouseEvent<HTMLElement>) => void;
  readonly optionalMetrics?: React.ReactNode;
}

const ExpandedCountryMetricsCard: React.FC<ExpandedCountryMetricsCardProps> = ({
  metrics,
  isLoading,
  onCollapse,
  onPerCapitaRankClick,
  onNationalGhgRankClick,
  optionalMetrics,
}) => (
  <Box className="mpw-expanded-country-card">
    <button
      onClick={(e) => {
        e.stopPropagation();
        onCollapse();
      }}
      title="Collapse metrics"
      aria-label="Collapse metrics"
      className="mpw-expanded-country-card__collapse"
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="currentColor"
        className="mpw-expanded-country-card__chevron"
      >
        <path d="M7 10l5 5 5-5z" />
      </svg>
    </button>

    <Box className="mpw-expanded-country-card__grid">
      <ExpandedNationalGhgCell
        metrics={metrics}
        isLoading={isLoading}
        onCollapse={onCollapse}
        onNationalGhgRankClick={onNationalGhgRankClick}
      />
      <ExpandedPerCapitaCell
        metrics={metrics}
        isLoading={isLoading}
        onPerCapitaRankClick={onPerCapitaRankClick}
      />
      {optionalMetrics}
    </Box>
  </Box>
);

/**
 * Expandable hero card displaying primary CO2e warming impact, optional
 * national GHG share and per-capita metrics, and secondary scope metrics.
 */
export const HeroImpactCard: React.FC<HeroImpactCardProps> = ({
  title,
  isLoading = false,
  metrics,
  variant = 'country',
  onYoYClick,
  onAbsoluteRankClick,
  onPerCapitaRankClick,
  onNationalGhgRankClick,
  heroIcon,
  optionalMetrics,
}) => {
  const [isExpanded, setIsExpanded] = React.useState<boolean>(false);
  const {
    absoluteValue,
    absoluteYoY,
    absoluteRank,
    absoluteRankNum,
    nationalGhgComparison,
    totalCount,
  } = metrics;
  const isCountryVariant = variant === 'country';
  const hasAbsoluteRank =
    !isLoading && hasDisplayValue(absoluteRank) && Boolean(onAbsoluteRankClick);

  return (
    <Box className="mpw-hero-card">
      <span className="mpw-hero-card__title">{title}</span>

      <Box
        display="flex"
        alignItems="center"
        justifyContent="space-between"
        flexWrap="wrap"
        className={`mpw-hero-card__primary${isExpanded ? ' mpw-hero-card__primary--expanded' : ''}`}
      >
        <Box display="flex" alignItems="center" flexWrap="wrap" className="mpw-hero-card__metrics">
          <MetricValue value={absoluteValue} isLoading={isLoading} icon={heroIcon} size="20px" />
          {(absoluteYoY || hasAbsoluteRank) && (
            <Box
              display="flex"
              flexDirection="column"
              alignItems="flex-start"
              className="mpw-hero-card__badges"
            >
              {absoluteYoY && <YoYBadge yoy={absoluteYoY} onClick={onYoYClick} />}
              {!isLoading && hasDisplayValue(absoluteRank) && onAbsoluteRankClick && (
                <RankClickableBadge
                  text={absoluteRank}
                  rankNum={absoluteRankNum}
                  totalCount={totalCount}
                  onClick={onAbsoluteRankClick}
                  className="mpw-rank-badge--compact"
                />
              )}
            </Box>
          )}
        </Box>

        {isCountryVariant && !isExpanded && (
          <CollapsedNationalGhgTile
            nationalGhgComparison={nationalGhgComparison ?? NOT_AVAILABLE_LABEL}
            isLoading={isLoading}
            onExpand={() => {
              setIsExpanded(true);
            }}
          />
        )}
      </Box>

      {/* For individual FIR cards, render "More metrics" toggle */}
      {!isCountryVariant && optionalMetrics && (
        <FirMoreMetricsSection
          isExpanded={isExpanded}
          onToggle={() => {
            setIsExpanded((prev) => !prev);
          }}
          optionalMetrics={optionalMetrics}
        />
      )}

      {isCountryVariant && isExpanded && (
        <ExpandedCountryMetricsCard
          metrics={metrics}
          isLoading={isLoading}
          onCollapse={() => {
            setIsExpanded(false);
          }}
          onPerCapitaRankClick={onPerCapitaRankClick}
          onNationalGhgRankClick={onNationalGhgRankClick}
          optionalMetrics={optionalMetrics}
        />
      )}
    </Box>
  );
};

/** Minimal FIR record shape required by `computeFirIndex`. */
export declare interface FirIdentifiable {
  readonly firId?: string;
}

/**
 * Resolves the active FIR array index from `selectedFirId` (case-insensitive)
 * or falls back to `selectedFirIdx` clamped to `[0, records.length - 1]`.
 * @visibleForTesting
 */
export function computeFirIndex(
  records: readonly FirIdentifiable[] | undefined | null,
  selectedFirIdx: number,
  selectedFirId?: string | null
): number {
  if (!records || records.length === 0) {
    return 0;
  }
  const safeSelectedIdx =
    selectedFirIdx >= 0 && selectedFirIdx < records.length ? selectedFirIdx : 0;

  if (selectedFirId) {
    const selId = String(selectedFirId || '')
      .trim()
      .toUpperCase();
    const idxById = records.findIndex(
      (r) =>
        String(r?.firId || '')
          .trim()
          .toUpperCase() === selId
    );
    if (idxById !== -1) {
      return idxById;
    }
  }

  return safeSelectedIdx;
}

/**
 * Clears `isLoading` once initial backend fetches have settled, preventing
 * infinite loading spinners or regression to the loading state on unrelated
 * cache notifications when a country record does not exist.
 * @visibleForTesting
 */
export function resolveSettledLoadingState(raw: CountryData, fetchSettled: boolean): CountryData {
  if (!fetchSettled || !raw.isLoading) return raw;
  return {
    ...raw,
    isLoading: false,
  };
}
