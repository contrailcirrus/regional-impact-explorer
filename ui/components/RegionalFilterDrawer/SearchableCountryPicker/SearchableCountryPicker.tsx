import { DownOutlined } from '@ant-design/icons';
import { Flex } from 'antd';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { resolveCountryIdentifier } from '../../../utils/country_metadata';
import type { SearchableCountryPickerProps } from '../RegionalFilterDrawer.types';
import {
  resolveSelectedCountryName,
  buildPickerRows,
  COUNTRY_LIST_LOADING_TEXT,
  emptyCountryListMessage,
} from '../utils/utils';
import './SearchableCountryPicker.scss';

export const SearchableCountryPicker: React.FC<SearchableCountryPickerProps> = ({
  selectedCountry,
  countryList,
  listStatus,
  onSelect,
  onOpen,
  onSearchCommit,
  firsForCountry,
  selectedFirId,
  onSelectFir,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const focusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastCommittedSearchRef = useRef('');

  const selectedCountryName = useMemo(
    () => resolveSelectedCountryName(selectedCountry, countryList, listStatus),
    [countryList, selectedCountry, listStatus]
  );

  const rows = useMemo(
    () => buildPickerRows(countryList, search, firsForCountry),
    [countryList, search, firsForCountry]
  );

  const selUpper = selectedCountry.trim().toUpperCase();
  const selFirUpper = (selectedFirId ?? '').trim().toUpperCase();

  const selectedFirLabel = useMemo(() => {
    if (!firsForCountry || !selFirUpper) return null;
    const country = countryList.find(
      (c) => resolveCountryIdentifier(c.isoA2, c.name).toUpperCase() === selUpper
    );
    if (!country) return null;
    return (
      firsForCountry(country).find((fir) => fir.firId.toUpperCase() === selFirUpper)?.label ?? null
    );
  }, [countryList, firsForCountry, selFirUpper, selUpper]);

  const selectRow = (index: number) => {
    const row = rows[index];
    if (!row) return;
    const countryIdentifier = resolveCountryIdentifier(row.country.isoA2, row.country.name);
    if (row.kind === 'fir' && onSelectFir) {
      onSelectFir(countryIdentifier, row.fir.firId);
    } else {
      onSelect(countryIdentifier);
    }
    setIsOpen(false);
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedIndex(0);
  }, [search, isOpen]);

  useEffect(() => {
    return () => {
      if (focusTimerRef.current !== null) {
        clearTimeout(focusTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        containerRef.current &&
        e.target instanceof Node &&
        !containerRef.current.contains(e.target)
      ) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isOpen]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => Math.min(prev + 1, rows.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      selectRow(selectedIndex);
      commitSearch();
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const commitSearch = () => {
    const query = search.trim().toLowerCase();
    if (!query || query === lastCommittedSearchRef.current) return;
    lastCommittedSearchRef.current = query;
    onSearchCommit?.();
  };

  return (
    <div ref={containerRef} className="searchable-country-picker">
      <Flex
        onClick={() => {
          const willOpen = !isOpen;
          setIsOpen(willOpen);
          if (willOpen) {
            setSearch('');
            lastCommittedSearchRef.current = '';
            if (focusTimerRef.current !== null) {
              clearTimeout(focusTimerRef.current);
            }
            focusTimerRef.current = setTimeout(() => inputRef.current?.focus(), 10);
            onOpen?.();
          }
        }}
        align="center"
        justify="space-between"
        className={`searchable-country-picker__trigger${
          isOpen ? ' searchable-country-picker__trigger--open' : ''
        }`}
      >
        <span
          title={selectedFirLabel ?? selectedCountryName}
          className={`searchable-country-picker__selected${
            selectedCountryName === COUNTRY_LIST_LOADING_TEXT
              ? ' searchable-country-picker__selected--loading'
              : ''
          }`}
        >
          {selectedFirLabel ?? selectedCountryName}
        </span>
        <DownOutlined aria-hidden="true" className="searchable-country-picker__caret" />
      </Flex>

      {isOpen && (
        <div className="searchable-country-picker__menu">
          <div className="searchable-country-picker__search-container">
            <input
              ref={inputRef}
              name="country-search"
              type="text"
              autoComplete="off"
              placeholder={firsForCountry ? 'Search country or FIR...' : 'Search country...'}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
              }}
              onBlur={commitSearch}
              onKeyDown={handleKeyDown}
              className="searchable-country-picker__search"
            />
          </div>
          <div className="searchable-country-picker__list">
            {rows.length === 0 ? (
              <div role="status" aria-live="polite" className="searchable-country-picker__empty">
                {countryList.length === 0
                  ? emptyCountryListMessage(listStatus)
                  : emptyCountryListMessage('ready')}
              </div>
            ) : (
              rows.map((row, index) => {
                const { country } = row;
                const countryIdentifier = resolveCountryIdentifier(country.isoA2, country.name);
                const isSelectedCountry =
                  selUpper === countryIdentifier.toUpperCase() ||
                  selUpper === country.name.trim().toUpperCase();
                const isFir = row.kind === 'fir';
                const isSelected = isFir
                  ? isSelectedCountry && row.fir.firId.toUpperCase() === selFirUpper
                  : isSelectedCountry && !(firsForCountry && selectedFirLabel);
                const isHighlighted = index === selectedIndex;
                return (
                  <div
                    key={
                      isFir
                        ? `${country.isoA2}_${country.name}_${row.fir.firId}`
                        : `${country.isoA2}_${country.name}`
                    }
                    onClick={() => {
                      selectRow(index);
                    }}
                    onMouseEnter={() => {
                      setSelectedIndex(index);
                    }}
                    className={`searchable-country-picker__option${
                      isFir ? ' searchable-country-picker__option--fir' : ''
                    }${
                      !isFir && firsForCountry ? ' searchable-country-picker__option--group' : ''
                    }${isSelected ? ' searchable-country-picker__option--selected' : ''}${
                      isHighlighted ? ' searchable-country-picker__option--highlighted' : ''
                    }`}
                  >
                    <span>{isFir ? `— ${row.fir.label}` : country.name}</span>
                    {isSelected && <span className="searchable-country-picker__check">✓</span>}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
