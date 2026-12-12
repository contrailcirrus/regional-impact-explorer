# `usePlausible`

`usePlausible()` returns an `emitEvent` function for recording a Plausible custom
event. Use it in any React component; when dashboard providers are present, it
automatically includes their context values (country, year, GWP horizon, and
metrics view mode). Outside those providers, it emits the event without the
unavailable dashboard properties.

```tsx
const emitEvent = usePlausible();

const handleTemporalModeChange = (mode: PlaybackMode) => {
  setPlaybackMode(mode);
  emitEvent('temporal-mode-select', { interval: mode });
};
```

Call the returned function as `emitEvent(eventName, props?, options?)`.
Automatically collected properties are merged with caller properties; caller
properties take precedence if they use the same key. Plausible event options
(`callback`, `revenue`, and `interactive`) can be passed as the third argument.

The Plausible client must be available as `window.plausible` when an event is
emitted. If it is unavailable, the event is skipped and a warning is logged so
analytics do not interrupt the user interaction. Event names are restricted to
`PlausibleEventName` in [`ui/types/index.ts`](../../types/index.ts); add a name
there and configure the corresponding goal in Plausible before wiring it to an
interaction.

## Tracked interactions

All event names below are in `PlausibleEventName` and their handlers are wired
in the UI. The corresponding goals still need to be configured in Plausible.

| Action                                                                           | Event name                     | Properties / timing                                                                                                                                                            |
| -------------------------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Open the country picker                                                          | `country-picker-open`          | `source: "filter-bar"`; fires when opened, not closed.                                                                                                                         |
| Search in the country picker                                                     | `country-search-use`           | Fires once on Enter or blur for a non-empty search; raw query text is not sent.                                                                                                |
| Select a country from the filter, map, metrics panel, or rankings                | `country-filter-select`        | `country`, `source` (`"filter-bar"`, `"map"`, `"metrics-panel"`, or `"rankings"`); includes the newly selected country.                                                        |
| Select a year                                                                    | `year-filter-select`           | `year`; fires only when the selection changes.                                                                                                                                 |
| Select a GWP horizon                                                             | `gwp-filter-select`            | `gwp`; fires only when the selection changes.                                                                                                                                  |
| Switch country/FIR metrics view                                                  | `metrics-view-mode-select`     | `view-mode`; fires only when the selection changes.                                                                                                                            |
| Select an FIR from chips, map, or rankings                                       | `fir-select`                   | `fir-id`, `source` (`"metrics-panel"`, `"map"`, or `"rankings"`); also logs a country change when the action changes country.                                                  |
| Toggle the map between impact and density                                        | `map-overlay-mode-toggle`      | `overlay-mode` (new mode).                                                                                                                                                     |
| Select all/monthly/hourly temporal playback                                      | `temporal-mode-select`         | `interval` (`"all"`, `"monthly"`, or `"hourly"`); this was the original demo event.                                                                                            |
| Play or pause the timeline                                                       | `timeline-playback-toggle`     | `playing`, `interval` (`"monthly"` or `"hourly"`), `source` (`"button"` or `"keyboard"`); only available in monthly/hourly playback.                                           |
| Choose a month/hour using the timeline                                           | `timeline-step-select`         | `interval` (`"monthly"` or `"hourly"`), `value` (month/hour code), `source` (`"button"` or `"keyboard"`).                                                                      |
| Expand/collapse metric details                                                   | `metric-details-toggle`        | `section` (`"above country"`, `"all outgoing flights"`, `"all controlled FIRs"`, or `"FIR total impact"`), `expanded`; `view-mode` separately identifies country/FIR view.     |
| Open a metric’s ranking popup                                                    | `metric-ranking-open`          | `metric` (metric key), `entity` (`"country"` or `"fir"`).                                                                                                                      |
| Open a year-over-year series popup                                               | `metric-yoy-open`              | `metric` (metric key), `entity` (`"country"` or `"fir"`).                                                                                                                      |
| Search within the rankings popup                                                 | `rankings-search`              | Fires once on Enter or blur for each distinct non-empty query in a popup session; raw query text is not sent.                                                                  |
| Adjust temporal heatmap thresholds                                               | `temporal-threshold-change`    | `threshold` (`"impact"` or `"traffic"`), `value`, and `fir-id` when available; fires on pointer release or when keyboard focus leaves the slider, not during each drag update. |
| Export temporal heatmap data as CSV                                              | `temporal-csv-export`          | `country`, `year`, and `fir-id` when relevant; fires after the download is initiated.                                                                                          |
| Follow an outgoing-flights Explorer link                                         | `outgoing-explorer-link-click` | `destination: "outgoing-flights-explorer"`.                                                                                                                                    |
| Retry loading available years after an error                                     | `available-years-retry`        | No extra properties; the dashboard providers have not mounted while years are unavailable.                                                                                     |
| Map country/FIR selections and ranking-row selections use the same event names   |
| as their corresponding filter actions, distinguished by `source`. High-frequency |
| hover, map-pan, and map-zoom interactions are intentionally not tracked.         |
