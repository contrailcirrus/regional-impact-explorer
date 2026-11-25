# React 18.3 migration plan

## Goal and scope

Upgrade the UI from React 16 to React 18.3 while retaining Material UI. Move
from Material UI v4 to Material UI v5 in the same migration so the installed UI
library declares support for the React version in use.

Out of scope:

- Migrating from Material UI to Ant Design.
- Upgrading React to 19.
- Redesigning the UI or enabling `StrictMode`.

## Current state

- [`package.json`](../../package.json) declares React and ReactDOM `^16.8.1`;
  the current lockfile resolves both to 16.14.0.
- The installed `@material-ui/core` is v4.12.4. Its peer dependency range ends
  at React 17, so upgrading React alone would leave an unsupported dependency
  combination.
- [`main.tsx`](../../main.tsx) mounts the dashboard with `ReactDOM.render`.
- [`vite.config.ts`](../../vite.config.ts) and [`tsconfig.json`](../../tsconfig.json)
  configure the classic JSX runtime.
- The test bootstrap in
  [`test_browser_globals.ts`](../../tests/test_browser_globals.ts) provides a
  custom React and Material UI module stub.
- The UI uses MUI `Box`, `CircularProgress`, `IconButton`, `MenuItem`, `Select`,
  and `Typography`. No `makeStyles` or custom MUI theme usage was found.

## Migration steps

### 1. Capture the baseline

- Run `npm ci`, `npm run typecheck`, `npm run lint`, `npm run format:check`,
  `npm test`, and `npm run build`.
- Record the current test count and lint warnings so existing warnings can be
  distinguished from regressions.
- Smoke-test the dashboard, year/GWP filters, map controls, popups, loading
  states, and error states.

### 2. Upgrade the dependency set together

- Set `react` and `react-dom` to 18.3.1.
- Move `@types/react` and `@types/react-dom` to compatible 18.x releases.
- Replace `@material-ui/core` with a Material UI v5 release whose peer
  dependencies explicitly support React 18.3.
- Add the Emotion packages required by Material UI v5 (`@emotion/react` and
  `@emotion/styled`).
- Update `package-lock.json` with a normal `npm install`; do not use
  `--legacy-peer-deps` or dependency overrides to bypass peer incompatibility.

Keep the React and MUI changes in the same migration branch so the dependency
set is installable and supported at each reviewed checkpoint.

### 3. Migrate Material UI v4 usage to v5

- Replace the `material-ui` alias imports with imports from `@mui/material`.
- Remove the `material-ui` path mapping from `tsconfig.json` and alias from
  `vite.config.ts`.
- Keep existing `Box` layouts and styling where compatible; adapt only props or
  types that changed between MUI v4 and v5.
- Confirm Emotion styles render in the intended order and that popovers,
  selects, and loading indicators retain their placement and appearance.

### 4. Adopt React 18 mounting and JSX

- In `main.tsx`, replace `ReactDOM.render` with `createRoot` from
  `react-dom/client`, retaining the existing guard for a missing `#root`.
- Change TypeScript's JSX setting to `react-jsx`.
- Configure the Vite React plugin to use the automatic JSX runtime (or remove
  the explicit classic-runtime override).
- Do not add `StrictMode` as part of this migration.

### 5. Update the test bootstrap

- Update the custom module hook and ESM test stub to resolve `@mui/material`
  instead of the old MUI specifier/package.
- Extend the React stub only for APIs the app or tests actually use; avoid
  implementing a general React renderer in the test shim.
- Keep the Jasmine test suite independent of DOM rendering unless a specific
  regression requires a browser-level test.

### 6. Validate and review behavior

Run the full baseline commands again:

```bash
npm ci
npm run typecheck
npm run lint
npm run format:check
npm test
npm run build
```

Then smoke-test:

- Initial dashboard mount and data loading.
- Year and GWP selection, including updates from the MUI v5 `Select`.
- Map controls, rankings popups, and YoY popups.
- Loading, empty, and failed-request states.
- Responsive layouts and focus/keyboard behavior for interactive controls.

## Completion criteria

- A clean install succeeds without peer-dependency overrides.
- Type-check, lint, formatting, Jasmine tests, and production build pass.
- No old `ReactDOM.render` calls or classic JSX runtime configuration remain.
- The dashboard and interactive controls behave and appear as before, aside
  from any separately approved visual changes.
- React remains on 18.3; React 19 is planned separately.

## Main risks

- React 18's `createRoot` enables concurrent rendering behavior and automatic
  batching. Verify effect-driven loading and state updates rather than assuming
  the old render timing.
- MUI v5 uses Emotion by default. Styling insertion order can affect existing
  inline and global styles even when component APIs are unchanged.
- React 18 type definitions may surface stricter or changed types around
  `ReactNode`, refs, and component props.
