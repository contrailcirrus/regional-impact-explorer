# Modal Context Extraction Plan

## Goal

Move the country-rankings and YoY-series popup request state out of `App` into a
dedicated modal context. Let the metrics panel open and close these app-level
popups through context actions, removing the open-request callback props threaded
through the dashboard.

## Current state and complete setter/callback trace

- [`App.tsx`](../../components/App/App.tsx) owns two independent state values:
  `rankingsRequest` / `setRankingsRequest` and `activeYoYSeries` /
  `setActiveYoYSeries`. It passes the setters to `RegionalDashboard`, renders
  each popup when its request is non-null, and clears that request on close.
- [`RegionalDashboard.tsx`](../../components/RegionalDashboard/RegionalDashboard.tsx)
  accepts both callbacks and passes them into `RegionalDashboardView` after the
  available-years gate is ready.
- [`RegionalDashboard.types.ts`](../../components/RegionalDashboard/RegionalDashboard.types.ts)
  declares both callbacks as `RegionalDashboardViewProps`.
- [`RegionalDashboardView.tsx`](../../components/RegionalDashboard/RegionalDashboardView.tsx)
  accepts both callbacks and forwards them to `ContrailMetricsPanel`.
- [`ContrailMetricsPanel.tsx`](../../components/ContrailMetricsPanel/ContrailMetricsPanel.tsx)
  declares and consumes the callbacks. `openRanking` builds the ranking request,
  including current selection and selection/search callbacks; `openYoYSeries`
  builds the series request. Both retain their existing analytics events.
- [`CountryRankingsPopup.tsx`](../../components/CountryRankingsPopup/CountryRankingsPopup.tsx)
  and [`YoYSeriesPopup.tsx`](../../components/YoYSeriesPopup/YoYSeriesPopup.tsx)
  define the request types consumed by these callbacks and popup props.

## Implementation progress

1. **Complete:** Added `ModalContext`, its provider and barrel, and a guarded
   `useModal` hook. The context exposes typed `openRankings(request)` and
   `openYoYSeries(request)` actions rather than raw React state setters.
2. **Complete:** The provider owns one discriminated active-modal value:
   `{ type: 'rankings'; request: CountryRankingsPopupRequest } |
{ type: 'yoYSeries'; request: YoYSeriesPopupRequest } | null`. Each open
   action replaces the current value; only the active popup is rendered, and
   closing clears the active value.
3. **Complete:** Mounted `ModalProvider` inside `AntdApp` in `App`, above
   `RegionalDashboard`, so both dashboard descendants and the popup host share
   the context while the popups retain Ant Design app context. Removed the
   request state, popup imports, and popup host JSX from `App`.
4. **Complete:** `ContrailMetricsPanel` uses `useModal()` and calls the matching
   open action from its existing `openRanking` / `openYoYSeries` handlers.
   Request payload construction, selection callbacks, and analytics remain in
   the trigger component.
5. **Complete:** Removed `onOpenRankings` and `onOpenYoYSeries` from
   `RegionalDashboard`, `RegionalDashboardViewProps`, `RegionalDashboardView`,
   and `ContrailMetricsPanel` props and forwarding. Unrelated selection
   callbacks and the Filter and ViewMode provider boundaries are unchanged.

## Verification

- **Complete:** Added focused provider tests for each open action, close
  behavior, replacement when opening the other modal, and the single-active
  modal invariant. The focused test file passes.
- **Complete:** Full UI suite passes (17 files, 434 tests), UI typecheck passes,
  and Prettier check passes. Changed-file ESLint reports no errors; it retains
  existing warnings in `ContrailMetricsPanel.tsx` and `RegionalDashboardView.tsx`.
- **Complete:** Confirmed the drilled callback and setter names no longer occur
  in component code. The ranking request still carries its selection/search
  callbacks, and both trigger handlers retain their existing analytics events.
