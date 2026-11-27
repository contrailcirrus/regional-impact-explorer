/**
 * @fileoverview Multi-year contrail metric time-series modal dialog and SVG
 * axis scale, coordinate mapping, and path construction helpers.
 */

import { Flex, Spin } from 'antd';
import React, { useEffect, useState } from 'react';
import { fetchTimeSeriesFromBackend, TimeSeriesData } from '../../utils/country_metadata';
import {
  UNIT_MILLIWATTS_PER_SQ_M,
  UNIT_RATIO_OF_NATIONAL_GHG,
  UNIT_RATIO_OF_WORLD_AVG_GHG_PER_CAPITA,
  unitDisplayLabel,
} from '../../utils/metric_formatters/metric_formatters';
import { ModalShell } from '../MetricsPanelWidgets';
import {
  buildSeriesSvgPaths,
  computeSeriesScale,
  deriveYoYPercent,
  getSeriesX,
  getSeriesY,
  hasFiniteValue,
} from './utils/utils';

import './YoYSeriesPopup.scss';

/** Props for the `YoYSeriesPopup` component. */
export interface YoYSeriesPopupProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly metricKey: string;
  readonly metricTitle: string;
  readonly categoryTitle?: string;
  readonly selectedCountry?: string;
  readonly selectedFirId?: string | null;
  readonly year: number;
  readonly gwp?: string;
  readonly anchorRect?: DOMRect | null;
}

/**
 * Fetches `/series/{metric}` for the selected country or FIR when opened,
 * positions the anchored modal dialog, and renders the SVG trend chart with
 * interactive year hover readouts.
 */
export const YoYSeriesPopup: React.FC<YoYSeriesPopupProps> = ({
  isOpen,
  onClose,
  metricKey,
  metricTitle,
  categoryTitle = 'Above country',
  selectedCountry,
  selectedFirId,
  year,
  gwp = 'GWP50',
  anchorRect,
}) => {
  const [data, setData] = useState<TimeSeriesData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [hoveredYear, setHoveredYear] = useState<number | null>(null);

  // Fetch multi-year data series on open or prop changes
  useEffect(() => {
    if (!isOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setData(null);
      setHoveredYear(null);
      return;
    }

    const abortController = new AbortController();
    setData(null);
    setHoveredYear(null);
    setLoading(true);

    void fetchTimeSeriesFromBackend(metricKey, {
      iso: selectedCountry,
      firId: selectedFirId,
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
          console.warn('Failed to fetch time series from backend:', err);
        }
      });

    return () => {
      abortController.abort();
    };
  }, [isOpen, metricKey, selectedCountry, selectedFirId, gwp]);

  if (!isOpen) return null;

  // Popup placement relative to anchorRect
  const popupWidth = 470;
  const popupHeight = 280;
  let left = 20;
  let top = 20;

  if (typeof window !== 'undefined') {
    if (anchorRect) {
      left = anchorRect.left;
      if (left + popupWidth > window.innerWidth - 20) {
        left = Math.max(16, window.innerWidth - popupWidth - 20);
      }
      top = Math.max(20, Math.min(window.innerHeight - popupHeight - 20, anchorRect.top - 50));
    } else {
      left = Math.max(16, (window.innerWidth - popupWidth) / 2);
      top = Math.max(20, (window.innerHeight - popupHeight) / 2);
    }
  }

  const points = data?.points ?? [];
  const { minVal, yUpper } = computeSeriesScale(points);

  // SVG dimensions
  const svgW = 420;
  const svgH = 175;
  const padLeft = 60;
  const padRight = 30;
  const padTop = 25;
  const padBottom = 30;
  const chartW = svgW - padLeft - padRight;
  const chartH = svgH - padTop - padBottom;

  const getX = (idx: number, total: number) => getSeriesX({ idx, total, padLeft, chartW });
  const getY = (val: number | null) => getSeriesY({ val, minVal, yUpper, padTop, chartH });

  // Build SVG Path
  const linePoints = points.map((p, i) => ({
    x: getX(i, points.length),
    y: getY(p.value),
    hasVal: hasFiniteValue(p),
    p,
  }));

  const validLinePoints = linePoints.filter((lp) => lp.hasVal);
  const baselineY = getY(Math.max(minVal, Math.min(0, yUpper)));
  const { pathD, areaD } = buildSeriesSvgPaths(linePoints, baselineY);

  // Y-axis grid ticks (3 ticks: 0, mid, max)
  const yTicks = [
    { val: minVal, y: padTop + chartH },
    { val: minVal + (yUpper - minVal) * 0.5, y: padTop + chartH * 0.5 },
    { val: yUpper, y: padTop },
  ];

  const formatTick = (val: number) => {
    // Dispatch on the machine unit identifier rather than formatted display
    // labels.
    if (
      data?.unit === UNIT_RATIO_OF_NATIONAL_GHG ||
      data?.unit === UNIT_RATIO_OF_WORLD_AVG_GHG_PER_CAPITA
    ) {
      // The value is a ratio; the axis is labelled '%'.
      return `${(val * 100).toFixed(1)}`;
    }
    if (data?.unit === UNIT_MILLIWATTS_PER_SQ_M) {
      return `${val.toFixed(1)}`;
    }
    const abs = Math.abs(val);
    if (abs >= 1_000_000_000) return `${(val / 1_000_000_000).toFixed(1)}B`;
    if (abs >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
    if (abs >= 1_000) return `${(val / 1_000).toFixed(0)}K`;
    if (abs > 0 && abs < 10) return Number(val.toFixed(2)).toString();
    return `${val.toFixed(0)}`;
  };

  const activeYearKey = hoveredYear ?? year;
  const activePointIdx = points.findIndex((p) => p.year === activeYearKey);
  const activePoint = activePointIdx >= 0 ? points[activePointIdx] : null;
  const activeYoY = activePointIdx >= 0 ? deriveYoYPercent(points, activePointIdx) : null;

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      top={top}
      left={left}
      width={popupWidth}
      height={popupHeight}
      headerContent={
        <>
          <Flex align="center" className="yoy-series-popup__header-badges">
            <span className="yoy-series-popup__category">{categoryTitle}</span>
            {activePoint != null && hasFiniteValue(activePoint) && (
              <span className="yoy-series-popup__active-point">
                {activePoint.year}: {formatTick(activePoint.value)}
                {activeYoY != null
                  ? ` (${activeYoY >= 0 ? '+' : ''}` + `${activeYoY.toFixed(1)}% YoY)`
                  : ''}
              </span>
            )}
          </Flex>
          <div className="yoy-series-popup__title">{data?.metricTitle ?? metricTitle}</div>
        </>
      }
    >
      {/* Content Body */}
      <div className="yoy-series-popup__body">
        {loading ? (
          <Flex vertical align="center" justify="center" className="yoy-series-popup__status">
            <Spin size="large" className="yoy-series-popup__spinner" />
            <div className="yoy-series-popup__status-label">Loading multi-year time-series...</div>
          </Flex>
        ) : points.length === 0 || validLinePoints.length === 0 ? (
          <Flex align="center" justify="center" className="yoy-series-popup__status">
            <div className="yoy-series-popup__empty-label">
              No historical time-series data available.
            </div>
          </Flex>
        ) : (
          <>
            {/* SVG Line Graph */}
            <div className="yoy-series-popup__chart-container">
              <svg viewBox={`0 0 ${svgW} ${svgH}`} className="yoy-series-popup__chart">
                <defs>
                  <linearGradient id="yoyAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-emphasis)" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="var(--color-emphasis)" stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {/* Horizontal Grid lines */}
                {yTicks.map((t, idx) => (
                  <g key={`grid_${idx}`}>
                    <line
                      x1={padLeft}
                      y1={t.y}
                      x2={padLeft + chartW}
                      y2={t.y}
                      stroke="var(--color-border-inverse-translucent)"
                      strokeDasharray="3 3"
                      strokeWidth="1"
                    />
                    <text
                      x={padLeft - 8}
                      y={t.y + 4}
                      textAnchor="end"
                      fontSize="10"
                      fill="var(--color-text-secondary)"
                      fontFamily="inherit"
                    >
                      {formatTick(t.val)}
                    </text>
                  </g>
                ))}

                {/* Y Axis Unit label */}
                {data?.unit && (
                  <text
                    x={padLeft}
                    y={padTop - 10}
                    textAnchor="start"
                    fontSize="10"
                    fontWeight="500"
                    fill="var(--color-text-secondary)"
                    fontFamily="inherit"
                  >
                    {unitDisplayLabel(data.unit)}
                  </text>
                )}

                {/* Area fill */}
                {areaD && <path d={areaD} fill="url(#yoyAreaGrad)" />}

                {/* Line stroke */}
                {pathD && (
                  <path
                    d={pathD}
                    fill="none"
                    stroke="var(--color-emphasis)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {/* Data Points & X Axis labels */}
                {linePoints.map((pt) => {
                  const isCurrentYear = pt.p.year === year;
                  const isHovered = hoveredYear === pt.p.year;
                  return (
                    <g
                      key={`pt_${pt.p.year}`}
                      className="yoy-series-popup__point"
                      onMouseEnter={() => {
                        setHoveredYear(pt.p.year);
                      }}
                      onMouseLeave={() => {
                        setHoveredYear(null);
                      }}
                    >
                      {/* Vertical dotted guide on hover/active */}
                      {(isHovered || (isCurrentYear && !hoveredYear)) && (
                        <line
                          x1={pt.x}
                          y1={padTop}
                          x2={pt.x}
                          y2={padTop + chartH}
                          stroke="var(--color-emphasis)"
                          strokeDasharray="2 2"
                          strokeWidth="1.2"
                          opacity="0.6"
                        />
                      )}

                      {/* X-axis tick label */}
                      <text
                        x={pt.x}
                        y={padTop + chartH + 18}
                        textAnchor="middle"
                        fontSize={isCurrentYear ? '12' : '11'}
                        fontWeight={isCurrentYear ? '700' : '500'}
                        fill={
                          isCurrentYear ? 'var(--color-emphasis)' : 'var(--color-text-secondary)'
                        }
                        fontFamily="inherit"
                      >
                        {pt.p.year}
                      </text>

                      {/* Point Marker */}
                      {pt.hasVal && (
                        <>
                          {/* Outer halo for active/hovered year */}
                          {(isCurrentYear || isHovered) && (
                            <circle
                              cx={pt.x}
                              cy={pt.y}
                              r={isHovered ? 8 : 7}
                              fill="none"
                              stroke="var(--color-emphasis)"
                              strokeWidth="2"
                              opacity="0.35"
                            />
                          )}
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={isCurrentYear || isHovered ? 5.5 : 4.5}
                            fill={
                              isCurrentYear || isHovered
                                ? 'var(--color-emphasis)'
                                : 'var(--color-bg-primary)'
                            }
                            stroke="var(--color-emphasis)"
                            strokeWidth="2.5"
                          />
                        </>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
          </>
        )}
      </div>
    </ModalShell>
  );
};
