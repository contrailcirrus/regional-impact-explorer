# React 19 migration plan

## Goal and scope

Upgrade the UI from React 18.3.1 to React 19, keeping Material UI 5.18.0.
Prefer the React 19 version already used by the sibling frontend repo, currently
19.3.0, and keep `react` and `react-dom` on the same release.

Out of scope:

- Migrating from Material UI to Ant Design.
- A UI redesign or enabling `StrictMode`.
- Unrelated Vite, TypeScript, or ESLint upgrades unless the migration exposes a
  direct compatibility requirement.

## Pre-migration state

- [`package.json`](../../package.json) currently pins React and ReactDOM at
  18.3.1 and uses React 18 type packages.
- MUI is `@mui/material` 5.18.0. Its peer dependency range includes React and
  ReactDOM 19, so there is no declared MUI peer-version blocker.
- [`main.tsx`](../../main.tsx) already mounts with `createRoot`.
- [`tsconfig.json`](../../tsconfig.json) already uses the automatic JSX runtime
  (`react-jsx`), and [`vite.config.ts`](../../vite.config.ts) uses the Vite
  React plugin defaults.
- No uses of `ReactDOM.render`, `hydrate`, `findDOMNode`, or
  `react-dom/test-utils` were found in the UI source.
- The Jasmine setup replaces React and MUI with test shims in
  [`test_browser_globals.ts`](../../tests/test_browser_globals.ts).

## Migration steps

### 1. Capture the React 18.3 baseline

Run the current checks before changing dependencies:

```bash
npm ci
npm run typecheck
npm run lint
npm run format:check
npm test
npm run build
```

Record failures and warnings separately from migration regressions. The last
observed test run had 431 specs; confirm the current baseline before comparing.

### 2. Upgrade React and type packages

- Update `react` and `react-dom` together to the selected React 19 release
  (prefer 19.3.0 to match the sibling repo if that remains its approved
  version).
- Update `@types/react` and `@types/react-dom` together to matching 19.x
  releases.
- Regenerate `package-lock.json` with a normal `npm install`.
- Confirm `npm ls react react-dom @mui/material` reports one compatible React
  version and no invalid peer dependencies. Do not bypass peer checks with
  `--legacy-peer-deps` or overrides.

### 3. Resolve React 19 type and API changes

- Run the TypeScript check and address errors surfaced by the React 19 type
  definitions, especially JSX types, refs, and React element/prop types.
- Recheck effects and callback refs for React 19 behavior changes; make only
  changes required for correctness.
- Keep the existing `createRoot` and automatic JSX runtime configuration.
- Keep `StrictMode` unchanged so this upgrade does not introduce its
  development-only effect checks at the same time.

### 4. Check the custom test environment

- Run the Jasmine suite with the existing React/MUI stubs.
- Update the stubs only if the React 19 packages or current tests require
  changed exports or behavior.
- Confirm tests still exercise the intended application helpers rather than
  depending on implementation details of the old React version.

### 5. Validate runtime behavior

Run the full checks again:

```bash
npm ci
npm run typecheck
npm run lint
npm run format:check
npm test
npm run build
```

Smoke-test dashboard mount, filter updates, popups, map controls, data loading,
and loading/error states in the browser. Confirm MUI styling and overlays still
render correctly.

## Completion criteria

- A clean install succeeds without peer-dependency overrides.
- React and ReactDOM resolve to the same selected React 19 release.
- MUI peer dependencies resolve cleanly with React 19.
- Type-check, lint, formatting, Jasmine tests, and production build pass.
- The browser smoke tests show no regressions in rendering or interaction.
- Ant Design remains out of scope and React 19 is the final target for this
  migration.

## Implementation outcome

- React and ReactDOM are pinned to 19.3.0; the React type packages use 19.x.
- A clean install and dependency-tree check succeed with one deduplicated React
  version and no invalid peer dependencies.
- Type-check, formatting, Jasmine tests (431 specs), and production build pass.
- Lint passes with the same 57 warnings observed before the migration.
- The browser confirms the dashboard mounts and displays its error state. Full
  data-driven interaction checks remain unverified because the local `/years`
  API endpoint returns HTTP 500 without the API service running.

## Main risks

- React 19 type definitions may surface issues that were not visible with the
  React 18 types.
- The custom test shim can conceal some runtime integration issues, so browser
  smoke testing remains necessary even if unit tests pass.
- MUI declares React 19 peer support, but interaction and visual behavior still
  need validation in this application.
