# `usePlausible`

`usePlausible()` returns an `emitEvent` function for recording a Plausible custom
event. It reads the active country, year, GWP horizon, and metrics view mode from
the dashboard contexts, so callers do not need to pass those values to the hook.
Use it in components rendered under both `FilterProvider` and
`ViewModeProvider`.

```tsx
const emitEvent = usePlausible();

const handleTemporalModeChange = (mode: PlaybackMode) => {
  setPlaybackMode(mode);
  emitEvent('temporal-mode-select', { mode });
};
```

Call the returned function as `emitEvent(eventName, props?, options?)`.
Automatically collected properties are merged with caller properties; caller
properties take precedence if they use the same key. Plausible event options
(`callback`, `revenue`, and `interactive`) can be passed as the third argument.

The Plausible client must be available as `window.plausible` when an event is
emitted. The hook throws if it is unavailable. Event names are restricted to
`PlausibleEventName` in [`ui/types/index.ts`](../../types/index.ts); add a name
there and configure the corresponding goal in Plausible before wiring it to an
interaction.

## Candidate interactions

The table is an inventory of possible product events, not an instruction to
track every interaction. Except for the existing temporal-mode demo event, the
names below are proposals only: they are not yet in `PlausibleEventName` and no
handlers have been added for them.

| Action                                                        | Proposed event name            | Useful properties / notes                                                                                                             |
| ------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| Open the country picker                                       | `country-picker-open`          | `source: "filter-bar"`                                                                                                                |
| Search in the country picker                                  | `country-search-use`           | Log once for a non-empty search, not on every keystroke; avoid sending the raw query.                                                 |
| Select a country from the filter, map, FIR panel, or rankings | `country-filter-select`        | `country`, `source`; pass the newly selected country explicitly because context still contains the previous value during the handler. |
| Select a year                                                 | `year-filter-select`           | `year`; pass the newly selected value explicitly.                                                                                     |
| Select a GWP horizon                                          | `gwp-filter-select`            | `gwp`; pass the newly selected value explicitly.                                                                                      |
| Switch country/FIR metrics view                               | `metrics-view-mode-select`     | `view-mode`; pass the selected value explicitly.                                                                                      |
| Select an FIR from chips, map, or rankings                    | `fir-select`                   | `fir-id`, `source`; include a country change separately when the action also changes country.                                         |
| Toggle the map between impact and density                     | `map-overlay-mode-toggle`      | `overlay-mode`                                                                                                                        |
| Select all/monthly/hourly temporal playback                   | `temporal-mode-select`         | `mode`. **Already wired as the demo event** in `RegionalDashboardView`.                                                               |
| Play or pause the timeline                                    | `timeline-playback-toggle`     | `playing`, `source` (`"button"` or `"keyboard"`)                                                                                      |
| Choose a month/hour using the timeline or keyboard            | `timeline-step-select`         | `interval` (`"month"` or `"hour"`), `value`, `source`                                                                                 |
| Expand/collapse additional metric details                     | `metric-details-toggle`        | `section` (country metrics or FIR more-metrics), `expanded`                                                                           |
| Open a metric’s ranking popup                                 | `metric-ranking-open`          | `metric`, `entity` (country or FIR)                                                                                                   |
| Open a year-over-year series popup                            | `metric-yoy-open`              | `metric`, `entity` (country or FIR)                                                                                                   |
| Search within the rankings popup                              | `rankings-search`              | Log a completed/non-empty search rather than every keystroke; avoid sending raw query text.                                           |
| Adjust temporal heatmap thresholds                            | `temporal-threshold-change`    | `threshold` (impact or traffic), `value`; only log after the user finishes adjusting - do not log every drag of the sliders.          |
| Export temporal heatmap data as CSV                           | `temporal-csv-export`          | `year`, `country`, and selected FIR when relevant                                                                                     |
| Follow an outgoing-flights Explorer link                      | `outgoing-explorer-link-click` | `destination`                                                                                                                         |
| Retry loading available years after an error                  | `available-years-retry`        | No extra properties required                                                                                                          |
| Close a rankings or year-over-year popup                      | `analysis-popup-close`         | `popup` (`"rankings"` or `"yoy-series"`)                                                                                              |

Map country/FIR selections and ranking-row selections can share the corresponding
country/FIR event names, distinguished by `source`. High-frequency hover,
map-pan, and map-zoom interactions are intentionally omitted as likely noisy
signals.
