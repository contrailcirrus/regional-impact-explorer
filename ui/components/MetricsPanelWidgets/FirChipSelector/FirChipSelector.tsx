import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FIR_TYPE_INTERNATIONAL } from '../../../utils/metric_formatters/metric_formatters';
import './FirChipSelector.scss';
import type { FirChipSelectorProps } from '../MetricsPanelWidgets.types';
import { computeChipWidth, computeDropdownWidth } from '../utils/utils';

export const FirChipSelector: React.FC<FirChipSelectorProps> = ({
  records,
  computedFirIdx,
  activeFir,
  onSelectFir,
  onSelectIdx,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState<number>(0);

  useEffect(() => {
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

  const { visibleLimit, hasOverflow } = useMemo(() => {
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
