/**
 * @fileoverview Searchable global country and Flight Information Region (FIR)
 * rankings modal dialog, row search filtering, selection matching, and scroll
 * positioning helpers.
 */

import { Flex, Spin } from 'antd';
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  fetchRankingsFromBackend,
  isCountrySelectionMatch,
  isValidCountryIso2,
  RankingItem,
  RankingsData,
  resolveCountryIdentifier,
} from '../../utils/country_metadata';
import {
  FIR_TYPE_INTERNATIONAL,
  formatMetricValue,
  formatSecondaryValue,
  NOT_AVAILABLE_LABEL,
} from '../../utils/metric_formatters/metric_formatters';
import { getRankBadgeColors, ModalShell } from '../MetricsPanelWidgets';
import {
  calculateTargetScroll,
  filterRankingItems,
  formatRankBadgeLabel,
  formatRankingSubtitle,
  isRankingItemSelected,
  resolveRankingTotalCount,
} from './utils/utils';

import './CountryRankingsPopup.scss';

/** Props for the `CountryRankingsPopup` component. */
export interface CountryRankingsPopupProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly metricKey: string;
  readonly metricTitle: string;
  readonly selectedCountry: string;
  readonly selectedFirId?: string | null;
  readonly year: number;
  readonly gwp?: string;
  readonly anchorRect?: DOMRect | null;
  readonly onSelectCountry: (countryName: string) => void;
  readonly onSelectFir?: (firId: string) => void;
}

/**
 * Fetches `/rankings/{year}/{metric}` when opened, filters rows by search
 * query, scrolls the active country or FIR row into view, and invokes
 * selection callbacks when a row is clicked.
 */
export const CountryRankingsPopup: React.FC<CountryRankingsPopupProps> = ({
  isOpen,
  onClose,
  metricKey,
  metricTitle,
  selectedCountry,
  selectedFirId,
  year,
  gwp = 'GWP50',
  anchorRect,
  onSelectCountry,
  onSelectFir,
}) => {
  const [data, setData] = useState<RankingsData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const listContainerRef = useRef<HTMLDivElement | null>(null);
  const selectedRowRef = useRef<HTMLDivElement | null>(null);

  // Fetch rankings whenever the popup is opened or parameters change
  useEffect(() => {
    if (!isOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setData(null);
      setSearchQuery('');
      return;
    }

    const abortController = new AbortController();
    setData(null);
    setLoading(true);

    void fetchRankingsFromBackend({
      metric: metricKey,
      year,
      gwp,
      signal: abortController.signal,
    })
      .then((res) => {
        if (!abortController.signal.aborted) {
          setData(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!abortController.signal.aborted) {
          setLoading(false);
          console.warn('Failed to load country rankings:', err);
        }
      });

    return () => {
      abortController.abort();
    };
  }, [isOpen, metricKey, year, gwp]);

  // Filter items by search query
  const filteredItems = useMemo(() => {
    if (!data?.items) return [];
    return filterRankingItems(data.items, searchQuery);
  }, [data?.items, searchQuery]);

  const isFirRanking = Boolean(data?.isFirRanking);

  const totalRankedCount = useMemo(
    () => resolveRankingTotalCount(data?.items, isFirRanking, year),
    [data?.items, isFirRanking, year]
  );

  const isSelected = useCallback(
    (item: RankingItem) =>
      isRankingItemSelected({
        item,
        isFirRanking,
        selectedCountry,
        selectedFirId,
      }),
    [isFirRanking, selectedFirId, selectedCountry]
  );

  const selectedItem = useMemo(() => {
    if (!filteredItems || filteredItems.length === 0) return null;
    return filteredItems.find(isSelected) ?? null;
  }, [filteredItems, isSelected]);

  const [, setWindowResizeEpoch] = useState<number>(0);

  // Recompute popup coordinates when the window resizes
  useEffect(() => {
    if (!isOpen) return;
    let resizeRaf: number | null = null;
    const handleResize = () => {
      const runResize = () => {
        resizeRaf = null;
        setWindowResizeEpoch((n) => n + 1);
      };
      if (typeof requestAnimationFrame === 'function') {
        if (resizeRaf != null) return;
        resizeRaf = requestAnimationFrame(runResize);
      } else {
        runResize();
      }
    };
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      if (resizeRaf != null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(resizeRaf);
      }
    };
  }, [isOpen]);

  // Auto-scroll so selected country/FIR is in the middle of the popup list
  useLayoutEffect(() => {
    if (!isOpen || loading || !data) return;

    const timer = setTimeout(() => {
      if (selectedRowRef.current && listContainerRef.current) {
        const itemTop = selectedRowRef.current.offsetTop;
        const containerH = listContainerRef.current.clientHeight;
        const itemH = selectedRowRef.current.clientHeight;
        listContainerRef.current.scrollTop = calculateTargetScroll({
          itemTop,
          itemHeight: itemH,
          containerHeight: containerH,
        });
      }
    }, 50);

    return () => {
      clearTimeout(timer);
    };
  }, [isOpen, loading, data, searchQuery]);

  if (!isOpen) return null;

  // Compute position (left vs. right depending on what fits best on screen)
  const popupWidth = 460;
  let popupHeight = 580;
  let left = 0;
  let top = 0;

  if (typeof window !== 'undefined') {
    // Dynamically extend popup height up to 760px when viewport height permits
    // (leaving at least 60px margin)
    popupHeight = Math.min(760, Math.max(580, window.innerHeight - 60));

    if (anchorRect) {
      const spaceRight = window.innerWidth - anchorRect.right;
      const spaceLeft = anchorRect.left;

      if (spaceLeft >= popupWidth + 20) {
        // Preferred to the left if anchor is on the right side
        left = anchorRect.left - popupWidth - 14;
      } else if (spaceRight >= popupWidth + 20) {
        // Position to the right
        left = anchorRect.right + 14;
      } else {
        // Center on screen
        left = Math.max(16, (window.innerWidth - popupWidth) / 2);
      }

      top = Math.max(20, Math.min(window.innerHeight - popupHeight - 20, anchorRect.top - 60));
    } else {
      left = Math.max(16, (window.innerWidth - popupWidth) / 2);
      top = Math.max(20, (window.innerHeight - popupHeight) / 2);
    }
  }

  const renderRankingRow = (item: RankingItem, rank: number | null) => {
    const selected = item === selectedItem;
    // NaN is not a rank, so unranked items get the neutral badge.
    const rankColors = getRankBadgeColors(rank ?? Number.NaN, totalRankedCount);
    const rankLabel = formatRankBadgeLabel(rank);
    const secondaryText = formatSecondaryValue(item.secondaryValue, data?.secondaryUnit);

    return (
      <div
        key={
          isFirRanking
            ? `${item.firId || `${item.firIcao}_${item.firName}`}_${rank}`
            : `${resolveCountryIdentifier(item.isoA2, item.name)}_${rank}`
        }
        ref={selected ? selectedRowRef : undefined}
        className={`country-rankings-popup__row${selected ? ' country-rankings-popup__row--selected' : ''}`}
        onClick={() => {
          if (isFirRanking) {
            const alreadyInSelected = isRankingItemSelected({
              item,
              isFirRanking: true,
              selectedCountry,
            });
            const primaryCountry = item.countries?.[0];
            const targetCountry = primaryCountry
              ? resolveCountryIdentifier(primaryCountry.isoA2, primaryCountry.name)
              : resolveCountryIdentifier(item.isoA2, item.countryName);
            if (targetCountry && !alreadyInSelected) {
              onSelectCountry(targetCountry);
            }
            if (onSelectFir && item.firId) {
              onSelectFir(item.firId);
            }
            onClose();
            return;
          }
          onSelectCountry(resolveCountryIdentifier(item.isoA2, item.name));
          onClose();
        }}
      >
        {/* Left: Rank badge + Name/Badges */}
        <Flex align="center" className="country-rankings-popup__row-content">
          {/* Rank Badge */}
          <span
            className="country-rankings-popup__rank-badge"
            style={{
              backgroundColor: selected ? 'var(--color-emphasis-subtle)' : rankColors.bgColor,
              color: selected ? 'var(--color-emphasis)' : rankColors.color,
              borderColor: selected ? 'var(--color-emphasis)' : rankColors.borderColor,
            }}
          >
            {rankLabel}
          </span>

          {/* Name & Metadata Badges */}
          <div className="country-rankings-popup__metadata">
            <Flex align="center" wrap="wrap" className="country-rankings-popup__metadata-items">
              <span
                className={`country-rankings-popup__name${selected ? ' country-rankings-popup__name--selected' : ''}`}
              >
                {item.name}
              </span>
              {isFirRanking && item.firIcao && (
                <span
                  className={`country-rankings-popup__fir-icao${selected ? ' country-rankings-popup__fir-icao--selected' : ''}`}
                >
                  {item.firIcao}
                </span>
              )}
              {isFirRanking && item.type && (
                <span
                  className={`country-rankings-popup__fir-type ${
                    item.type === FIR_TYPE_INTERNATIONAL
                      ? 'country-rankings-popup__fir-type--international'
                      : 'country-rankings-popup__fir-type--domestic'
                  }`}
                >
                  {item.type}
                </span>
              )}

              {/* FIR Managing Country Tags (Clickable) */}
              {isFirRanking && item.countries && item.countries.length > 0 && (
                <div className="country-rankings-popup__country-tags">
                  {item.countries.map((c) => {
                    const countryKey = resolveCountryIdentifier(c.isoA2, c.name);
                    const isCountryActive = isCountrySelectionMatch({
                      isoA2: c.isoA2,
                      name: c.name,
                      selectedCountry,
                    });
                    return (
                      <button
                        type="button"
                        key={`${item.firId || item.firIcao}_${countryKey}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!isCountryActive && countryKey) {
                            onSelectCountry(countryKey);
                          }
                          if (onSelectFir && item.firId) {
                            onSelectFir(item.firId);
                          }
                          onClose();
                        }}
                        title={
                          isValidCountryIso2(c.isoA2)
                            ? `Open ${c.name} (${c.isoA2}) for ${item.name}`
                            : `Open ${c.name} for ${item.name}`
                        }
                        className={`country-rankings-popup__country-tag${isCountryActive ? ' country-rankings-popup__country-tag--active' : ''}`}
                      >
                        <span>{c.name}</span>
                        {isValidCountryIso2(c.isoA2) && (
                          <span className="country-rankings-popup__country-tag-iso">
                            ({c.isoA2})
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {!isFirRanking && (
                <span
                  className={`country-rankings-popup__country-iso${selected ? ' country-rankings-popup__country-iso--selected' : ''}`}
                >
                  {item.isoA2}
                </span>
              )}

              {!isFirRanking && selected && (
                <span className="country-rankings-popup__active-label">ACTIVE</span>
              )}
            </Flex>
          </div>
        </Flex>

        {/* Right: Value, formatted in the user's locale from the raw
           number. */}
        <div className="country-rankings-popup__value-container">
          <span
            className={`country-rankings-popup__value${selected ? ' country-rankings-popup__value--selected' : ''}`}
          >
            {item.value == null || !Number.isFinite(item.value)
              ? NOT_AVAILABLE_LABEL
              : formatMetricValue(item.value, data?.unit)}
          </span>
          {!isFirRanking && secondaryText && (
            <span className="country-rankings-popup__secondary-value">{secondaryText}</span>
          )}
        </div>
      </div>
    );
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      top={top}
      left={left}
      width={popupWidth}
      height={popupHeight}
      headerPadding="16px 20px 12px 20px"
      closeButtonVariant="transparent"
      closeButtonTitle="Close ranking window (Esc)"
      closeButtonAriaLabel="Close rankings"
      headerContent={
        <>
          <div className="country-rankings-popup__title">{data?.title || metricTitle}</div>
          <div className="country-rankings-popup__subtitle">
            {formatRankingSubtitle(totalRankedCount, isFirRanking ? 'global FIRs' : 'countries')}
          </div>
        </>
      }
      headerControls={
        <div className="country-rankings-popup__search-container">
          <input
            type="text"
            placeholder={
              isFirRanking
                ? 'Search FIR name, ICAO, or country...'
                : 'Search country or ISO code...'
            }
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
            }}
            className="country-rankings-popup__search"
          />
        </div>
      }
      footer={
        <div className="country-rankings-popup__footer">
          <span>
            {isFirRanking
              ? 'Click a row or country tag to open that country and ' + 'view this FIR'
              : 'Click any country to switch view'}
          </span>
          <span className="country-rankings-popup__selection">
            {isFirRanking && (selectedItem || selectedFirId)
              ? `Selected FIR: ${selectedItem?.name || selectedFirId}`
              : selectedCountry
                ? `Selected: ${selectedCountry}`
                : ''}
          </span>
        </div>
      }
    >
      {/* Scrollable list */}
      <div ref={listContainerRef} className="country-rankings-popup__list">
        {loading ? (
          <Flex
            vertical
            align="center"
            justify="center"
            className="country-rankings-popup__loading"
          >
            <Spin size="large" className="country-rankings-popup__spinner" />
            <div className="country-rankings-popup__loading-label">
              {isFirRanking
                ? 'Loading full global FIR ranking...'
                : 'Loading full global ranking...'}
            </div>
          </Flex>
        ) : filteredItems.length === 0 ? (
          <Flex align="center" justify="center" className="country-rankings-popup__empty">
            {!searchQuery.trim()
              ? 'No ranking data available.'
              : isFirRanking
                ? `No FIRs match "${searchQuery}"`
                : `No countries match "${searchQuery}"`}
          </Flex>
        ) : (
          filteredItems.map((item) => renderRankingRow(item, item.rank))
        )}
      </div>
    </ModalShell>
  );
};
