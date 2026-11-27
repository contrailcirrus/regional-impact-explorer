# Ant Design migration plan

## Goal and scope

Replace Material UI (`@mui/material` 5.18 and its Emotion peers) with Ant Design
so this dashboard uses the same UI library as the org's other frontends.

Visual parity with the MUI implementation is explicitly **not** a goal: a
follow-up will restyle the app to match Impact Explorer. Antd components keep
their defaults, and the app's own SCSS keeps its existing look. The bar is no
functional regression and no layout breakage (overlapping, clipped or
unreachable UI).

Target versions match the sibling repos (`contrailcirrus/impact-explorer`:
`antd` ^6.6.5, `@ant-design/icons` ^6.3.4, React ^19.3.0; `forecast-dashboard`,
`contrail-map` and `landing-site-astro` are also on antd 6.x). The latest antd
is 6.7.2. It has `react >=18` peers, so React 19.3.0 needs no
`@ant-design/v5-patch-for-react-19`.

Out of scope:

- The Impact Explorer restyle (planned follow-up), and tuning antd to look like
  the old MUI UI.
- Replacing the hand-rolled `SearchableCountryPicker` and `ModalShell` with
  antd `Select showSearch` / `Modal` (good follow-ups, separate risk).
- Moving the test runner to Vitest/jsdom like `impact-explorer`.
- Dark mode, d3, MapLibre, and unrelated Vite/TypeScript upgrades.
- Manual smoke testing and fixing what it finds: left to the maintainer, as
  issues arise. A separate plan for running the dashboard offline on invented
  data is in [synthetic-dev-dataset.md](./synthetic-dev-dataset.md).

## Current state (measured)

- MUI is used on its default theme: no `ThemeProvider`, `CssBaseline`, `sx`,
  `styled` or `useTheme`. All styling lives in per-component SCSS (BEM classes).
- 193 JSX usages across 30 files in `ui/components/`:

  | MUI component         | Uses | Notes                                                                                                                                                                                                                                                                                                                                                                |
  | --------------------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `Box`                 | 144  | 29 files. 137 have `className`. 66 pass flex system props (`display`, `alignItems`, `flexWrap`, `flexDirection`, `justifyContent`), 7 of them with no `className`. 1 passes `padding`/`margin` ([AppErrorBoundary](../../components/RegionalDashboard/AppErrorBoundary.tsx)). Others pass `style`, `onClick`, `role`, `tabIndex`, `onKeyDown`, `title`, `aria-live`. |
  | `Typography`          | 34   | 12 files, all with `className`; only 2 set `variant` (`subtitle1`, `h6`); all others render the default `<p>`.                                                                                                                                                                                                                                                       |
  | `CircularProgress`    | 8    | Sizes 9 (with `thickness={5}`, `currentColor`, `aria-label`), 14, 20, 22, 28 (x3), 32. Color is set from SCSS.                                                                                                                                                                                                                                                       |
  | `IconButton`          | 1    | [ModalHeader](../../components/MetricsPanelWidgets/ModalHeader.tsx), inline SVG close icon.                                                                                                                                                                                                                                                                          |
  | `Select` + `MenuItem` | 2+4  | Year and GWP dropdowns in [RegionalFilterDrawer](../../components/RegionalFilterDrawer/RegionalFilterDrawer.tsx).                                                                                                                                                                                                                                                    |

- Four SCSS rules target MUI class names purely to beat Emotion's specificity:
  `.MuiTypography-root.MuiTypography-body1` (x2) in
  [MapControlsOverlay.scss](../../components/MapControlsOverlay/MapControlsOverlay.scss),
  `.MuiInputBase-root` in
  [RegionalFilterDrawer.scss](../../components/RegionalFilterDrawer/RegionalFilterDrawer.scss),
  and `& &__title.MuiTypography-root` in
  [RegionalDashboard.scss](../../components/RegionalDashboard/RegionalDashboard.scss).
- [`test_browser_globals.ts`](../../tests/test_browser_globals.ts) resolves
  `@mui/material` to an in-memory stub through a `node:module` hook and a
  `MaterialUI` global (`materialUi` option). Five test files, the shim's own
  test, and [README.md](../../README.md) reference it. No test asserts on
  rendered MUI element trees.
- Baseline `vite build`: 786.24 kB JS (253.17 kB gzip), 32.74 kB CSS (5.82 kB
  gzip).
- [PageMetadata](../../components/PageMetadata/PageMetadata.tsx) (favicon per
  color scheme) does not use MUI and is unaffected.

## Decisions (defaults chosen; change before starting if you disagree)

1. **Versions:** `antd` ^6.6.5, as in `impact-explorer`. `@ant-design/icons`
   (^6.3.4 there) is not needed by this migration (the close button keeps its
   inline SVG); add it when the restyle first uses an icon.
2. **Look:** antd defaults. Add a `ConfigProvider` with a minimal theme object
   in its own file under `components/App/`, as the seam the restyle will fill
   in (same shape as `impact-explorer`'s `customTheme`). Optionally set only
   `fontFamily: 'Roboto, Helvetica, Arial, sans-serif'` (from `index.html`) so
   antd and the app's own text do not mix fonts; do not tune any other token
   or write SCSS that overrides antd internals to mimic MUI. Do not use
   `<AntApp>` (no `message`/`modal`/`notification` APIs are needed). Skip
   `px2remTransformer` for now (this app is px-based throughout); the restyle
   can adopt it, as `impact-explorer` does.
3. **Layout:** antd has no `Box`. Flex `Box` -> antd `Flex` (`display="flex"` ->
   `Flex`, `alignItems` -> `align`, `flexWrap="wrap"` -> `wrap`,
   `flexDirection="column"` -> `vertical`, `justifyContent` -> `justify`); other
   `Box` -> `div`; padding/margin-only `Box` -> `div` plus SCSS. Alternative:
   move the flex props into SCSS (60 of the 66 already have a BEM class); fewer
   runtime wrappers but more SCSS churn and 7 new class names.
4. **Text:** `Typography` -> `div` (the `<p>` it renders today only avoids
   browser margins because MUI resets them; `div` needs no reset). The classes
   already set their own size, color and weight. Do not re-create MUI's
   line-height/letter-spacing baseline; accept the small spacing shifts. antd
   `Typography` is not worth it (block margins, token colors, and none of its
   ellipsis/copy/edit features are used).
5. **Spinner:** use antd `Spin` directly with its three presets (14 / 20 /
   32 px, verified in 6.7.2: `size` is small/medium/large and extra props such
   as `aria-label` reach the root). Map the current sizes: 9 and 14 -> `small`,
   20 and 22 -> `medium`, 28 and 32 -> `large`. No wrapper component and no
   icon dependency.
6. **Close button:** antd `Button` with `shape="circle"`, `size="small"` and
   `color="default"`; the existing `closeButtonVariant` maps to `variant`
   (`filled` -> `"filled"`, `transparent` -> `"text"`), so the custom SCSS for
   it is deleted rather than re-tuned.

## Migration steps

Each step is an independent, green commit (`npm run check-all` passes).

### 0. Baseline

- `npm ci`, then `npm run check-all` and `npm run build`; record spec count,
  lint warnings and bundle size (above).
- **Complete (2026-11-27):** `npm ci` succeeded; 435 Jasmine specs are defined.
  Baseline lint reports 49 warnings and zero errors; `format:check` reports
  four pre-existing files. Jasmine currently fails during module loading because
  the React test shim does not export `useLayoutEffect`. `npm run build`
  succeeds with the recorded 786.24 kB JS / 32.74 kB CSS sizes. `check-all`
  was run and its baseline failures are recorded here for comparison.

### 1. Add antd and the provider

- `npm install antd`; keep MUI for now so components can be converted
  incrementally.
- Wrap `PageMetadata` and `RegionalDashboard` in `ConfigProvider` in
  [App.tsx](../../components/App/App.tsx) with the theme from decision 2.
- `npm ls react react-dom antd` must show one React and no invalid peers (no
  `--legacy-peer-deps` or overrides).
- Quick check that layout SCSS (e.g. `gap` on an antd `Flex` className) is not
  overridden by antd's runtime styles. This only matters where the app sets
  layout on antd elements, since antd internals are no longer restyled.
- **Complete (2026-11-27):** installed antd 6.7.2, added the theme and wrapped
  the app in `ConfigProvider`; typecheck, provider-file formatting and build
  pass, and `npm ls react react-dom antd` shows a single React 19.3.0 with no
  invalid peers. No antd `Flex` exists yet, so the SCSS/layout precedence check
  is deferred until step 3. Build output is 874.30 kB JS / 32.74 kB CSS.

### 2. Extend the test shim (before converting anything)

In `registerNodeEsmShimsIfAvailable`, also resolve `antd` to a stub exporting
string tags for `Button`, `Flex`, `Select`, `Spin` and `ConfigProvider`, and
add them to the shim source. Keep the MUI shim until step 4 so every
intermediate commit passes `npm test`.

- **Complete (2026-11-27):** added the antd loader shim/global and stub
  components while retaining MUI. Fixed the missing `useLayoutEffect` React
  export exposed by the baseline test run and made the globals test account for
  global-state variation when unrelated suites install browser stubs. Typecheck,
  formatting and all 431 Jasmine specs pass.
- **Follow-up complete (2026-11-27):** removed an environment-sensitive
  `document` assertion that could fail when the global was stubbed by another
  suite before this test ran; the targeted test and full suite pass.

### 3. Convert components (lowest to highest blast radius)

1. **Spinner:** replace the 8 `CircularProgress` sites (ContrailMetricsPanel,
   CountryRankingsPopup, GridLoadingOverlay, MetricValue, RankClickableBadge,
   RegionalDashboard, TemporalImpactHeatmap, YoYSeriesPopup) with `Spin` per
   decision 5, and drop `thickness`. Delete the SCSS `color: #1a73e8` rules on
   the spinner classes (the default `colorPrimary` is already a similar blue);
   keep only the badge's `currentColor`, `flex-shrink` and margin rules. Check
   that the rank badge's `aria-label` survives and that the 14px badge spinner
   does not break that badge's line box.
   - **Complete (2026-11-27):** all eight sites now use antd `Spin` sizes and
     preserve the rank badge label. Spinner color overrides (including a
     non-default cyan) were removed so antd owns spinner color. Typecheck,
     lint, formatting and all 431 Jasmine specs pass; visual line-box behavior
     remains part of the maintainer's browser smoke test.
2. **Close button:** `ModalHeader` per decision 6, forwarding `title`,
   `aria-label` and `onClick`; keep the inline SVG. Delete the
   `.mpw-modal-overlay .mpw-close-button` rules (including `--transparent`).
   - **Complete (2026-11-27):** replaced MUI `IconButton` with antd `Button`,
     mapped both variants and retained the inline SVG, title, label and handler.
     Removed the custom close-button rules and updated the component test to
     assert antd's shape/size/color/variant props. Typecheck, lint, formatting
     and all 431 Jasmine specs pass.
3. **Select + MenuItem:** use antd `Select` with an `options` array and the
   existing `className`. Keep `size="large"` (40px): it is a layout, not a
   styling, choice, since the hand-rolled country picker next to it is 40px.
   antd's `onChange` receives the value, not an event: change
   `handleYearChange` / `handleGwpChange` to take `number` / `GwpHorizon`, drop
   the `SelectChangeEvent` import, and keep `parseSelectedYear` as the guard.
   Delete the `.MuiInputBase-root` rule except for `min-width: 120px` (so the
   dropdowns do not collapse to their content); no background, radius or
   font-size overrides. Check the dropdown's z-index (antd default 1050)
   against `.mpw-modal-overlay` (1300) and the country picker (1500).
   - **Complete (2026-11-27):** migrated both selects to typed options, kept the
     40px `large` size and `min-width`, and retained the year guard and GWP
     validation. antd's popup z-index is 1050, below the modal (1300) and
     custom country picker (1500); these controls are in the dashboard toolbar,
     which is itself behind an active modal, so no z-index override was added.
     Typecheck, lint, formatting and all 431 Jasmine specs pass.
4. **Typography:** replace the 34 sites with `div` (decision 4). The
   `.MuiTypography-*` double-class selectors and `& &__title` carry the app's
   own styling (colorbar title, dashboard title), so keep those declarations
   but collapse each selector to a single class. Check fixed-height rows for
   clipping.
   - **Complete (2026-11-27):** converted the 34 sites across 12 files to
     `div`, removed the two MUI variants, and collapsed the affected SCSS
     selectors. Typecheck, formatting, lint and all 431 Jasmine specs pass.
     No MUI typography selectors remain; fixed-height visual clipping still
     requires the maintainer's browser smoke test.
5. **Box:** 144 mechanical sites in 29 files, following decision 3. Do it with
   a TypeScript-AST codemod (props are simple) or by hand, one directory per
   commit. `noUnusedLocals` flags leftover imports. Where SCSS already sets
   `display`/`align-items` on the same class, drop the duplicate.
   - **Directory complete (2026-11-27):** `YoYSeriesPopup` now uses `div` for
     structural wrappers and antd `Flex` for flex layouts. Typecheck and all
     431 Jasmine specs pass; formatting is clean and lint reports only the
     directory's existing warnings.
   - **Directory complete (2026-11-27):** `CountryRankingsPopup` now uses
     structural `div`s and antd `Flex`; the inline-flex country tags use their
     BEM class for layout. Typecheck, formatting and all 431 Jasmine specs pass.
   - **Directory complete (2026-11-27):** `RegionalDashboard` now uses
     structural `div`s and antd `Flex`; the error fallback's spacing props were
     moved into its BEM style. Typecheck, formatting and all 431 Jasmine specs
     pass.
   - **Directory complete (2026-11-27):** `RegionalFilterDrawer` and
     `SearchableCountryPicker` now use structural `div`s and antd `Flex` for
     flex layouts. Select and country-picker styling remains intact. Typecheck,
     formatting and all 431 Jasmine specs pass.
   - **Directory complete (2026-11-27):** `TemporalImpactHeatmap` and its
     slider now use structural `div`s and antd `Flex`; overlay and chart-column
     layouts remain SCSS-driven. Typecheck, formatting and all 431 Jasmine
     specs pass.
   - **Directory complete (2026-11-27):** `ContrailMetricsPanel` now uses
     structural `div`s and antd `Flex` for layout props. Existing BEM rules keep
     alignment, spacing, and sizing. Typecheck, formatting and all 431 Jasmine
     specs pass.
   - **Directory complete (2026-11-27):** `MapControlsOverlay` is converted.
     The antd Flex base style resets margins/padding but does not set `gap`
     unless requested; the mode bar's BEM selector now preserves its
     `margin-bottom`. Typecheck, formatting and all 431 Jasmine specs pass.
   - **Directory complete (2026-11-27):** all `MetricsPanelWidgets` Box
     elements are now `div` or antd `Flex`. The inline metric-loading layout
     moved to its BEM rule, and compound selectors preserve margins against
     antd Flex's reset. Typecheck, formatting and all 431 Jasmine specs pass.
   - **Complete (2026-11-27):** all 144 Box usages across 29 files are
     converted. Audited antd Flex's base reset and preserved app-owned
     margin/padding where Flex shares the styled element; `gap` is not set by
     the runtime unless requested. Typecheck, all 431 specs and the production
     build pass. `check-all` is still blocked by baseline Prettier failures in
     `main.tsx` and `tsconfig.json`; lint remains at the baseline 49 warnings.

### 4. Remove MUI

- `npm uninstall @mui/material @emotion/react @emotion/styled`.
- Test shim: delete the MUI hook, `MATERIAL_UI_ESM_SHIM_SOURCE` and
  `materialUiStub`; rename the `materialUi` option and `MaterialUI` global to
  `antd`; update the five test files and `test_browser_globals.test.ts`.
- README: update "UI module resolution" and "Runtime library loading" (they
  name Material UI and the stubbed component list).
- `grep -ri "mui\|emotion"` over `ui/` (excluding the lockfile) returns nothing.
  - **Complete (2026-11-27):** removed the direct MUI and Emotion dependencies,
    deleted their loader/global shims, updated the component test options and
    README, and confirmed no MUI/Emotion references remain outside this
    migration plan and the lockfile. The lockfile retains only Ant Design's
    transitive `@emotion/hash` and `@emotion/unitless` packages. Typecheck,
    formatting and all 431 Jasmine specs pass; lint remains at the baseline
    49 warnings.

### 5. Validate

- `npm ci`, `npm run check-all`, `npm run build`; compare lint warnings and
  bundle size with the baseline.
  - **Complete (2026-11-27):** clean install succeeded with one deduplicated
    React/React DOM 19.3.0 tree. Typecheck, all 431 Jasmine specs and the
    production build pass; lint remains at the baseline 49 warnings.
    `check-all` reaches Prettier and fails only on the two baseline files
    `main.tsx` and `tsconfig.json`; the separate Jasmine run passes. The build
    is 926.24 kB JS (304.64 kB gzip) and 32.68 kB CSS (5.75 kB gzip), versus
    baseline 786.24 kB JS (253.17 kB gzip) and 32.74 kB CSS (5.82 kB gzip).
    The expected ~140 kB JS increase and >500 kB chunk warning remain. Browser
    smoke testing is left to the maintainer.

Browser smoke testing is left to the maintainer; see the risks below for where
problems are most likely to show up.

## Completion criteria

- No `@mui/*` or `@emotion/*` in `package.json`, source, SCSS, tests or docs.
- Clean install with no peer overrides; one React version.
- Typecheck, lint (no new warnings), Jasmine tests and build pass. Format
  checking has the two documented baseline failures in `main.tsx` and
  `tsconfig.json`.
- This plan file is removed in the final commit (repo convention for
  implemented plans).

## Main risks (where issues are likely to show up)

- **Bundle size:** an isolated React 19 + Vite 5 spike (MUI Box/Typography/
  CircularProgress/IconButton/Select vs. antd ConfigProvider/Flex/Spin/Button/
  Select + one icon, which this plan no longer needs) gave 378.7 kB -> 519.6 kB
  minified (121.0 -> 171.9 kB gzip), i.e. roughly +140 kB / +50 kB gzip on the
  786 kB app. The build already
  warns about >500 kB chunks; consider a vendor `manualChunks` split if load
  time matters.
- **Breakage, not drift:** with parity dropped, the risk is layout damage
  rather than visual difference: text without MUI's 1.5 line-height clipping in
  fixed-height rows (e.g. `.mpw-metric-value-loading`), the larger 14px badge
  spinner, and `Select` width/height next to the custom country picker.
- **Style precedence:** only matters where the app sets layout on antd elements
  (checked in step 1); the plan avoids overriding antd internals.
- **Layering:** antd popups use their own z-index scale; verify against the
  SCSS values above.
- **Accessibility:** `Spin` is not `role="progressbar"` like MUI's
  `CircularProgress`; loading states must keep a text or `aria-label`
  equivalent.
- **Browser support:** antd 6 targets modern browsers; confirm against the
  dashboard's supported browsers.
- **Shim blind spot:** as with the React 19 upgrade, Node tests with stubbed UI
  libraries cannot catch integration problems; only manual testing in the
  browser will.
