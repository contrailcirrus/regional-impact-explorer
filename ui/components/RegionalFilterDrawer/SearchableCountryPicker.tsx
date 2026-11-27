import { Flex } from 'antd';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { resolveCountryIdentifier } from '../../utils/country_metadata';
import './RegionalFilterDrawer.scss';
import type { SearchableCountryPickerProps } from './RegionalFilterDrawer.types';
import {
  resolveSelectedCountryName,
  filterCountryOptions,
  COUNTRY_LIST_LOADING_TEXT,
  emptyCountryListMessage,
} from './utils/utils';

export const SearchableCountryPicker: React.FC<SearchableCountryPickerProps> = ({
  selectedCountry,
  countryList,
  listStatus,
  onSelect,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const focusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const selectedCountryName = useMemo(
    () => resolveSelectedCountryName(selectedCountry, countryList, listStatus),
    [countryList, selectedCountry, listStatus]
  );

  const sortedCountries = useMemo(
    () => filterCountryOptions(countryList, search),
    [countryList, search]
  );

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
      setSelectedIndex((prev) => Math.min(prev + 1, sortedCountries.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (sortedCountries[selectedIndex]) {
        onSelect(
          resolveCountryIdentifier(
            sortedCountries[selectedIndex].isoA2,
            sortedCountries[selectedIndex].name
          )
        );
        setIsOpen(false);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const selUpper = selectedCountry.trim().toUpperCase();

  return (
    <div ref={containerRef} className="regional-filter-picker">
      <Flex
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) {
            setSearch('');
            if (focusTimerRef.current !== null) {
              clearTimeout(focusTimerRef.current);
            }
            focusTimerRef.current = setTimeout(() => inputRef.current?.focus(), 10);
          }
        }}
        align="center"
        justify="space-between"
        className={`regional-filter-picker__trigger${
          isOpen ? ' regional-filter-picker__trigger--open' : ''
        }`}
      >
        <span
          className={`regional-filter-picker__selected${
            selectedCountryName === COUNTRY_LIST_LOADING_TEXT
              ? ' regional-filter-picker__selected--loading'
              : ''
          }`}
        >
          {selectedCountryName}
        </span>
        <span className="regional-filter-picker__caret">{isOpen ? '▲' : '▼'}</span>
      </Flex>

      {isOpen && (
        <div className="regional-filter-picker__menu">
          <div className="regional-filter-picker__search-container">
            <input
              ref={inputRef}
              type="text"
              placeholder="Search country..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
              }}
              onKeyDown={handleKeyDown}
              className="regional-filter-picker__search"
            />
          </div>
          <div className="regional-filter-picker__list">
            {sortedCountries.length === 0 ? (
              <div role="status" aria-live="polite" className="regional-filter-picker__empty">
                {countryList.length === 0
                  ? emptyCountryListMessage(listStatus)
                  : emptyCountryListMessage('ready')}
              </div>
            ) : (
              sortedCountries.map((country, index) => {
                const countryIdentifier = resolveCountryIdentifier(country.isoA2, country.name);
                const isSelected =
                  selUpper === countryIdentifier.toUpperCase() ||
                  selUpper === country.name.trim().toUpperCase();
                const isHighlighted = index === selectedIndex;
                return (
                  <div
                    key={`${country.isoA2}_${country.name}`}
                    onClick={() => {
                      onSelect(countryIdentifier);
                      setIsOpen(false);
                    }}
                    onMouseEnter={() => {
                      setSelectedIndex(index);
                    }}
                    className={`regional-filter-picker__option${
                      isSelected ? ' regional-filter-picker__option--selected' : ''
                    }${isHighlighted ? ' regional-filter-picker__option--highlighted' : ''}`}
                  >
                    <span>{country.name}</span>
                    {isSelected && <span className="regional-filter-picker__check">✓</span>}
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
