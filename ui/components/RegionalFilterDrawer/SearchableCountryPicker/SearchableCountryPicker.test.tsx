import { fireEvent, render, screen } from '@testing-library/react';
import { SearchableCountryPicker } from './SearchableCountryPicker';

describe('SearchableCountryPicker analytics callbacks', () => {
  it('reports opening and commits a non-empty search only once', () => {
    const onOpen = vi.fn();
    const onSearchCommit = vi.fn();
    render(
      <SearchableCountryPicker
        selectedCountry="CH"
        countryList={[{ name: 'Switzerland', isoA2: 'CH' }]}
        listStatus="ready"
        onSelect={vi.fn()}
        onOpen={onOpen}
        onSearchCommit={onSearchCommit}
      />
    );

    fireEvent.click(screen.getByText('Switzerland'));
    expect(onOpen).toHaveBeenCalledOnce();

    const search = screen.getByPlaceholderText('Search country...');
    fireEvent.change(search, { target: { value: 'no matching country' } });
    fireEvent.keyDown(search, { key: 'Enter' });
    fireEvent.blur(search);

    expect(onSearchCommit).toHaveBeenCalledOnce();
    expect(onSearchCommit).toHaveBeenCalledWith();
  });
});
