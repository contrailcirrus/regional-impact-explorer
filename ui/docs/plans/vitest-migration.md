# Vitest migration plan

## Progress

- Commit 0: baseline files formatted; `npm run check-all` passes. Ready to commit.
- Commit 1: upgraded Vite, `@vitejs/plugin-react` and TypeScript; `npm run check-all`
  and `npm run build` pass. The dev page returns HTTP 200; `/years` is routed to
  localhost:9090 but returns 502 because the backend is not running. Ready to commit.
- Commit 2: added Vitest 5, jsdom, Testing Library and the shared test setup.
  Jasmine still reports its baseline suite, Vitest passes with no tests, and
  `npm run check-all` passes. Ready to commit.
- Commit 3: migrated the four pure-logic utility test files. All 142 Vitest
  specs pass, the remaining Jasmine suite passes, and `npm run check-all` passes.
  Ready to commit.
- Commit 4: migrated the three component-logic test files and removed their
  browser stubs. All 191 Vitest specs and the remaining Jasmine suite pass;
  `npm run check-all` passes. Ready to commit.
- Commit 5: migrated `dashboard_geo_utils`, including explicit no-op spies and
  Vitest mock types. All 270 Vitest specs, the remaining Jasmine suite and
  `npm run check-all` pass. Ready to commit.
- Commit 6: migrated `country_metadata`, including async rejection assertions,
  fetch-call inspection, and strict deep equality to preserve Jasmine's handling
  of explicit undefined keys. All 404 Vitest specs and 27 remaining Jasmine
  specs pass; `npm run check-all` passes. Ready to commit.
- Commit 7: split the three widget render blocks and fake-React helpers into
  `MetricsPanelWidgets.render.test.ts` without changing the runner or spec count.
  The 404 Vitest and 27 Jasmine specs pass; `npm run check-all` passes. Ready to commit.
- Commit 8: migrated the remaining widget logic tests, including the canvas
  measurement mocks, to Vitest/jsdom. All 419 Vitest specs and 12 Jasmine specs
  pass; `npm run check-all` passes. Ready to commit.
- Commit 9: replaced the fake-React render tests with Testing Library against
  real React and antd. All 426 Vitest specs and the 5 remaining browser-harness
  Jasmine specs pass; `npm run check-all` passes. Ready to commit.
- Commit 10: removed the Jasmine browser-global harness and dependencies, enabled
  Vitest's default test discovery, and added the final test scripts. All 426 specs
  across 11 files pass via `npm run check-all`; `test:ui -- --watch` served its
  authenticated UI endpoint. Ready to commit.
- Commit 11: enabled Vitest globals and their TypeScript/ESLint declarations,
  removed explicit Vitest runtime imports from test files, and retained the
  `Mock` type import. All 426 specs and `npm run check-all` pass. Ready to commit.
- Commit 12: updated both READMEs for Node.js 24 and Vitest's watch, one-shot,
  and UI commands, and corrected the API URL documentation. `npm run check-all`
  passes. Ready to commit.
- Commit 13: added `.npmrc` and `.ncurc.json`; npm reports `engine-strict=true`,
  the npm registry URL, and Node v24.19.0. `npm run check-all` passes. Ready to commit.

## Goal and scope

Replace Jasmine (run on plain Node through `tsx`) with Vitest so the UI test
toolchain matches
[Impact Explorer](https://github.com/contrailcirrus/impact-explorer)
(`contrailcirrus/impact-explorer`): Vitest 5, jsdom, Testing Library, `globals: true`,
`test` / `test:ui` / `test:run` scripts, and current versions of the surrounding
toolchain (Vite 8, `@vitejs/plugin-react` 6, TypeScript 6).

The work is a sequence of commits (numbered 0 to 14 below), each of which leaves
`npm run check-all` green. There are no CI workflows for the UI in this repository,
so `npm run check-all` is the gate.

What this removes:

- `tests/test_browser_globals.ts` (a ~290-line harness of hand-written `window`,
  `document`, `React` and `antd` stubs plus a `node:module.registerHooks` loader
  that replaces `react`, `react/jsx-runtime`, `antd` and `.scss` imports).
- `jasmine`, `@types/jasmine` and `tsx`.
- The Node.js 22.15+ requirement that exists only for `registerHooks`.

Out of scope (see [Follow-ups](#follow-ups)):

- Coverage reporting, browser mode and new tests beyond the MetricsPanelWidgets
  render tests that have to be rewritten anyway.
- Impact Explorer's tsconfig project references and stricter compiler flags
  (`verbatimModuleSyntax`, `erasableSyntaxOnly`, ...), which need source changes.
- Upgrading unrelated dependencies (`d3` 5, `@types/d3`, React patch releases).

## Findings

A throwaway spike (a copy of `ui/` in `/tmp`, since deleted) established:

- **The toolchain bump is clean on its own.** With Vite 8.3, `@vitejs/plugin-react`
  6.3, TypeScript 6.0.3 and `@types/node` installed and no source changes,
  `tsc --noEmit` passes, `vite build` succeeds (about 1 s), `eslint .` reports the
  same 0 errors / 49 warnings as today, and all 431 Jasmine specs pass.
- **TypeScript 7 is not an option yet.** TypeScript 7.0.2 is published, but the
  latest `typescript-eslint` (8.74) declares `typescript: >=4.8.4 <6.1.0`.
  Impact Explorer is on `^6.0.3`, so target TypeScript 6.
- **Vitest 5 needs Vite >= 6.4** (peer `^6.4.0 || ^7 || ^8`) and Node
  `^22.12 || ^24 || >=26`. This repo is on Vite 5.4, so the Vite upgrade is a
  prerequisite and cannot be skipped.
- **Only one test file really needs the React stub.** Three of the four
  component test files (`RegionalFilterDrawer`, `YoYSeriesPopup`,
  `CountryRankingsPopup`) call `installBrowserGlobalStubs` only so that importing
  the module does not crash. Under Vitest + jsdom with Vite's real React and antd
  they need no stubs: after removing the stub calls, the `RegionalFilterDrawer`
  and `YoYSeriesPopup` files pass unchanged (26 tests, jsdom, shuffled order).
  Only the `HeroImpactCard`, `ModalShell` and `RankClickableBadge` blocks of
  `MetricsPanelWidgets.test.ts` (about 200 lines) rely on the fake
  `useState` / `useEffect` / `createElement` and inspect the returned element
  tree.
- **`vitest/globals` and `@types/jasmine` cannot share a type-check.** With both
  loaded, `tsc` reports 0 errors only because `skipLibCheck` is on; with it off
  there are 19 duplicate-declaration errors, so `expect` / `spyOn` typings would
  be ambiguous. During the transition, converted files therefore import
  `describe`, `it`, `expect`, `vi`, ... from `'vitest'` explicitly (local imports
  shadow the Jasmine globals), and the globals switch happens in one dedicated
  commit after Jasmine is gone.

Current suite (baseline): 11 files, about 8.2k lines, 431 specs, about 1 s end to
end. Baseline checks: `typecheck` passes, `lint` reports 0 errors and 49
warnings, but **`format:check` already fails** on `main.tsx` (no semicolons) and
`tsconfig.json` (trailing comma), so `check-all` is red before any work starts.
Commit 0 fixes that so the per-commit gate is meaningful.

| File                                 | Lines | `spyOn` (bare) | `createSpy` | `.and.*` | `toBeTrue/False` | Other Jasmine API | Uses stubs        |
| ------------------------------------ | ----: | -------------: | ----------: | -------: | ---------------: | ----------------: | ----------------- |
| `utils/metric_formatters`            |   337 |              0 |           0 |        0 |                0 |                 0 | no                |
| `utils/opportunity_scale`            |   224 |              0 |           0 |        0 |                1 |                 0 | no                |
| `utils/geo_raster`                   |   905 |              0 |           0 |        0 |                9 |                 0 | no                |
| `utils/temporal_heatmap_model`       |  1383 |              0 |           0 |        0 |               18 |                 6 | no                |
| `utils/dashboard_geo`                |  1500 |         12 (6) |           9 |       17 |               22 |                 9 | `beforeAll` only  |
| `utils/country_metadata`             |  2563 |        57 (15) |           2 |       48 |               17 |                17 | no                |
| `components/RegionalFilterDrawer`    |   135 |              0 |           0 |        0 |                0 |                 0 | load only         |
| `components/YoYSeriesPopup`          |   177 |              0 |           0 |        0 |                0 |                 0 | load only         |
| `components/CountryRankingsPopup`    |   418 |              0 |           0 |        0 |                9 |                 0 | load only         |
| `components/MetricsPanelWidgets`     |   494 |              2 |           7 |        4 |                7 |                 0 | yes (fake React)  |
| `tests/test_browser_globals.test.ts` |    79 |              0 |           0 |        0 |               12 |                 8 | tests the harness |

"Other Jasmine API" counts `jasmine.any`, `jasmine.objectContaining`,
`toThrowError`, `toHaveBeenCalledOnceWith` and `.calls.*`. The 21 bare `spyOn`
calls (no `.and.` strategy) are the main behavioural hazard; see
[Translation reference](#translation-reference).

## Target versions

Impact Explorer resolves dependencies with `npm-check-updates` and a 7-day
cooldown (`.ncurc.json`: `cooldown: 7`). Where a newer major than Impact Explorer's
exists and is compatible, prefer it. Resolve the exact versions at execution time
with `npx npm-check-updates --cooldown 7`; the table is a snapshot for
2026-11-27 (only releases at least 7 days old).

| Package                     | This repo now | Impact Explorer | Target                              |
| --------------------------- | ------------- | --------------- | ----------------------------------- |
| `vite`                      | `^5.1.4`      | `^8.3.4`        | `^8.3.8` (8.4.0 is inside cooldown) |
| `@vitejs/plugin-react`      | `^4.2.1`      | `^6.1.1`        | `^6.3.0`                            |
| `typescript`                | `^5.3.3`      | `^6.0.3`        | `^6.0.3` (not 7, see Findings)      |
| `vitest`                    | n/a           | `^5.1.0`        | `^5.1.1` (5.1.2 is inside cooldown) |
| `@vitest/ui`                | n/a           | not listed      | same version as `vitest`            |
| `jsdom`                     | n/a           | `^30.1.1`       | `^31.0.1`                           |
| `@testing-library/react`    | n/a           | `^16.3.3`       | `^16.3.3`                           |
| `@testing-library/dom`      | n/a           | `^10.4.2`       | `^10.4.2`                           |
| `@testing-library/jest-dom` | n/a           | `^7.0.1`        | `^8.0.0`                            |
| `@types/node`               | transitive    | `^26.6.2`       | `^26.6.2`                           |

Notes:

- `vitest` pins `@vitest/ui` to its own exact version in `peerDependencies`, so
  the two must always move together. Impact Explorer has a `test:ui` script but no
  `@vitest/ui` dependency, so `vitest --ui` there prompts for an install; add the
  dependency here so the script works.
- jsdom 31 requires Node `^22.22.2 || ^24.15 || >=26`; `.nvmrc` (24.19.0) and
  `engines` (`>=24 <25`) already satisfy it.
- `@types/node` 26 describes a newer runtime than Node 24. That matches Impact
  Explorer; keep it unless it causes type errors.

## Conventions for every commit

- Gate: `npm run check-all` passes (typecheck, lint with 0 errors, format check,
  tests) from commit 0 onward. Lint warnings must not increase from the baseline
  of 49.
- Conventional-commit subjects scoped `(ui)`, as in the existing history.
- Test-conversion commits convert whole files and never leave a file runnable
  under both runners.
- **Transitional routing (commits 2-9):** both runners are driven by explicit file
  lists. `vitest.config.ts` has `test.include` listing the migrated files, and the
  `test:legacy` Jasmine script excludes the same files with `'!path'` patterns.
  Each conversion commit moves its files from the Jasmine side to the Vitest side;
  both lists are deleted in commit 10.
- **Transitional imports (commits 3-9):** migrated files start with
  `import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';`
  (only what each file uses). They also drop `import 'jasmine'` and every
  `installBrowserGlobalStubs` / `restoreBrowserGlobals` call and import. These
  imports are removed in commit 11.
- Migrated files keep their meaning: do not weaken or delete assertions to make a
  conversion pass.

## Commit sequence

### Phase 0: green baseline

**0. `style(ui): apply Prettier to main.tsx and tsconfig.json`**

- Run `npx prettier --write main.tsx tsconfig.json` (adds the missing semicolons,
  drops the trailing comma). Formatting only; confirm `npm run check-all` now
  passes.

### Phase 1: toolchain

**1. `build(ui): upgrade Vite, React plugin and TypeScript`**

- `package.json`: `vite`, `@vitejs/plugin-react`, `typescript` to the target
  versions; regenerate `package-lock.json`.
- No source or config changes are expected (confirmed by the spike). If
  `vite.config.ts` needs a tweak, it will be around the Sass option
  (`css.preprocessorOptions.scss.api: 'modern'`) or the `server.proxy` block; verify
  both.
- Verify: `npm run check-all`, `npm run build`, and a manual `npm run dev` smoke
  test (page loads, proxied `/years` request reaches the backend). The chunk-size
  advisory printed by `vite build` pre-dates this change and is left alone.
- Still on Jasmine, so this commit is independently revertable.

### Phase 2: Vitest alongside Jasmine

**2. `build(ui): add Vitest, jsdom and Testing Library`**

- Add `vitest`, `@vitest/ui`, `jsdom`, `@testing-library/react`,
  `@testing-library/dom`, `@testing-library/jest-dom` and `@types/node` as dev
  dependencies.
- Add `vitest.config.ts` (separate from `vite.config.ts`, like Impact Explorer, so
  the dev proxy and `define` stay out of tests):
  `plugins: [react()]`, `test.environment: 'jsdom'`, `test.globals: false` (for
  now), `test.setupFiles: ['./tests/test-setup.ts']`, an empty `test.include`
  with `passWithNoTests: true`, `restoreMocks: true` (Jasmine restores spies
  after every spec; Vitest does not unless told to) and `sequence.shuffle: true`
  (Jasmine randomizes order; confirm the option shape against the Vitest 5 docs).
  Exclude `vitest.config.ts` from `tsconfig.json` next to `vite.config.ts`.
  `api/url.ts` reads `import.meta.env.VITE_API_BASE_URL` defensively, which keeps
  working because the variable is simply undefined under Vitest.
- Add `tests/test-setup.ts`, based on Impact Explorer's `src/test-setup.ts`:
  `cleanup()` after each test, `@testing-library/jest-dom/vitest`,
  `ResizeObserver` and `matchMedia` stubs for antd. Also stub
  `HTMLCanvasElement.prototype.getContext` to return `null` so jsdom does not log
  "Not implemented" noise in the text-measuring tests (the current stub does the
  same: "canvases have no 2D context"). Add Impact Explorer's `getComputedStyle`
  pseudo-element proxy only if antd rendering needs it.
- Scripts: rename today's `test` to `test:legacy`; add `test:run` (`vitest run`);
  `check-all` runs `npm run test:legacy && npm run test:run`.
- Verify: `check-all` still reports the same 431 Jasmine specs and Vitest passes
  with no tests.

### Phase 3: convert the tests

Each commit also updates the two routing lists (see Conventions) and applies the
[translation reference](#translation-reference).

**3. `test(ui): migrate pure-logic util tests to Vitest`**

- `metric_formatters`, `opportunity_scale`, `geo_raster_utils`,
  `temporal_heatmap_model`.
- Mechanical: `toBeTrue/False`, `toThrowError`, `jasmine.any`, add the Vitest
  import, remove `import 'jasmine'`. A one-off codemod (not committed) is fine;
  review the diff.
- First real check that the Vite pipeline handles `d3` 5 and the other imports of
  these modules under jsdom.

**4. `test(ui): migrate component logic tests to Vitest`**

- `RegionalFilterDrawer`, `YoYSeriesPopup`, `CountryRankingsPopup`.
- Delete the `beforeAll` / `afterAll` stub blocks; real React and antd load through
  Vite. `CountryRankingsPopup` also needs the `toBeTrue/False` rewrite.

**5. `test(ui): migrate dashboard_geo_utils tests to Vitest`**

- 12 `spyOn` calls (6 bare), 9 `createSpy`, 17 `.and.*`, `jasmine.Spy` types, and
  `globalThis.fetch` spies.
- Review every bare `spyOn` for call-through. Replace `jasmine.Spy` with Vitest's
  `Mock` type.

**6. `test(ui): migrate country_metadata tests to Vitest`**

- The largest file: 57 `spyOn` calls (15 bare) and 48 `.and.*`. Convert by hand
  with a codemod for the obvious cases, then review every spy.
- Audit expectations that mention `undefined` (about 46 lines across the suite,
  concentrated here): Vitest's `toEqual` ignores properties whose value is
  `undefined` while Jasmine's does not. Use `toStrictEqual` where presence or
  absence of the key is what the test is checking.

**7. `refactor(ui): split MetricsPanelWidgets render tests into their own file`**

- Move the `HeroImpactCard`, `ModalShell` and `RankClickableBadge` blocks and the
  fake-React setup (`mockUseStateValue`, `effectCleanups`,
  `windowKeydownListeners`, `configureWidgetTestGlobals`) verbatim into
  `MetricsPanelWidgets.render.test.ts`. Still Jasmine; pure move, spec count
  unchanged.

**8. `test(ui): migrate MetricsPanelWidgets logic tests to Vitest`**

- What remains in `MetricsPanelWidgets.test.ts`: the pure helpers plus two
  `spyOn(document, 'createElement')` canvas tests and `createSpy('measureText')`,
  which become `vi.spyOn(document, 'createElement').mockReturnValue(...)` and
  `vi.fn()` under jsdom.

**9. `test(ui): render MetricsPanelWidgets with Testing Library`**

- `git mv MetricsPanelWidgets.render.test.ts MetricsPanelWidgets.render.test.tsx`
  and rewrite it with `render` / `screen` / `fireEvent` against real React and
  antd. Drop the fake hooks and keydown-listener bookkeeping.
- Preserve the behaviours under test, expressed as user-visible assertions:
  - `HeroImpactCard`: country variant shows a collapsed National GHG tile by
    default and expands on toggle; FIR variant shows a "More metrics" toggle
    instead of the National GHG tile.
  - `ModalShell`: renders nothing and registers no keydown listener when closed;
    renders header content and the antd close button (title "Close ranking
    window (Esc)"); calls `onClose` on backdrop click but not on card click
    (propagation stopped); calls `onClose` on Escape and removes the listener on
    unmount (spy on `window.removeEventListener`).
  - `RankClickableBadge`: red top-25, neutral unknown-total and green
    parsed-total variants when `totalCount` is omitted.
- Needs real antd under jsdom, which is why the `ResizeObserver` and `matchMedia`
  stubs exist in the setup file.
- After this commit, no product test remains on Jasmine; only the browser-global
  harness tests remain for removal in commit 10.

### Phase 4: remove Jasmine and finish parity

**10. `test(ui): remove Jasmine and the browser-global harness`**

- Delete `tests/test_browser_globals.ts` and `tests/test_browser_globals.test.ts`
  (it only tests the harness).
- Remove `jasmine`, `@types/jasmine` and `tsx` (the only user of `tsx` is the old
  `test` script); remove `test:legacy`, the routing lists, and
  `passWithNoTests`; let `test.include` fall back to Vitest's default glob.
- Final scripts, matching Impact Explorer: `"test": "vitest"`,
  `"test:ui": "vitest --ui"`, `"test:run": "vitest run"`, and `check-all` ending in
  `npm run test:run`.
- Verify the spec count is still 431 (plus or minus the harness test, the split,
  and any added render tests; account for every difference) and that
  `npm run check-all` passes.

**11. `test(ui): use Vitest globals`**

- `vitest.config.ts`: `test.globals: true`.
- `tsconfig.json`: `"types": ["vite/client", "vitest/globals"]`. The jest-dom
  matchers are typed through the `@testing-library/jest-dom/vitest` import in the
  setup file; confirm `toBeInTheDocument()` type-checks.
- `eslint.config.js`: `globals.jasmine` becomes `globals.vitest` for test files.
  `noFocusedTestsRule.js` is already identical to Impact Explorer's and already
  covers `describe`, `it` and `test`; leave it.
- Remove the explicit runtime `'vitest'` imports from every test file (keep
  `import type { Mock } from 'vitest'`), as in Impact Explorer. Mechanical;
  verify with `npm run typecheck && npm run lint`.

**12. `docs(ui): document the Vitest test setup`**

- `ui/README.md`: delete the "In the standalone `npm test` run ..." paragraph and
  the antd stub-list instructions (lines about `test_browser_globals.ts`); rewrite
  the testing section: `npm test` is watch mode, `npm run test:run` is the one-shot
  run, `npm run test:ui` opens the UI; Node.js 24 (per `engines` / `.nvmrc`), no
  `registerHooks` requirement.
- Root `README.md`: the prerequisites line ("Node.js 22.15+ ... `npm test` uses
  `module.registerHooks`") and the "run the frontend unit tests" snippet
  (`npm test` -> `npm run test:run`).
- `ui/api/url.ts`: the doc comment says the unit tests run outside Vite where
  `import.meta.env` is undefined; no longer true. Update the comment (the optional
  chaining can stay as a harmless guard or be dropped).

**13. `chore(ui): adopt Impact Explorer's npm configuration`** (optional parity)

- Add `.npmrc` (`registry=https://registry.npmjs.org/`, `engine-strict=true`) and
  `.ncurc.json` (`cooldown: 7`, `format: ["time", "cooldown"]`, `doctor: true`,
  `doctorTest: "npm run check-all"`). `engine-strict` makes installs fail outright
  on the wrong Node version, so mention it in the commit message.

**14. `docs(ui): retire the Vitest migration plan`**

- Delete this file, as was done for the React and Ant Design migration plans.

## Translation reference

| Jasmine                                                            | Vitest                                                 |
| ------------------------------------------------------------------ | ------------------------------------------------------ |
| `toBeTrue()` / `toBeFalse()`                                       | `toBe(true)` / `toBe(false)`                           |
| `spyOn(o, 'm')` (no strategy)                                      | `vi.spyOn(o, 'm').mockImplementation(() => undefined)` |
| `.and.returnValue(v)`                                              | `.mockReturnValue(v)`                                  |
| `.and.returnValues(a, b)`                                          | `.mockReturnValueOnce(a).mockReturnValueOnce(b)`       |
| `.and.callFake(fn)`                                                | `.mockImplementation(fn)`                              |
| `.and.resolveTo(v)`                                                | `.mockResolvedValue(v)`                                |
| `.and.rejectWith(e)`                                               | `.mockRejectedValue(e)`                                |
| `.and.throwError(e)`                                               | `.mockImplementation(() => { throw ... })`             |
| `jasmine.createSpy('n')`                                           | `vi.fn()` (`.mockName('n')` if the name matters)       |
| `jasmine.Spy` (type)                                               | `Mock` (type import from `'vitest'`)                   |
| `spy.calls.allArgs()`                                              | `spy.mock.calls`                                       |
| `spy.calls.mostRecent().args`                                      | `spy.mock.lastCall`                                    |
| `spy.calls.reset()`                                                | `spy.mockClear()`                                      |
| `jasmine.any(X)`                                                   | `expect.any(X)`                                        |
| `jasmine.objectContaining({...})`                                  | `expect.objectContaining({...})`                       |
| `toThrowError(...)`                                                | `toThrow(...)`                                         |
| `toHaveBeenCalledOnceWith(...)`                                    | `toHaveBeenCalledExactlyOnceWith(...)`                 |
| `toBe`, `toEqual`, `toContain`, `toBeCloseTo`, `toHaveBeenCalled*` | unchanged (see the `toEqual` caveat)                   |

Behavioural differences to guard against:

- **Call-through.** Jasmine's `spyOn` replaces the method with a stub that returns
  `undefined`; `vi.spyOn` calls the original. Every one of the 21 bare `spyOn`
  calls needs an explicit `mockImplementation`.
- **Restoring spies.** Jasmine restores spies after each spec. `restoreMocks: true`
  in `vitest.config.ts` keeps that behaviour; do not drop it.
- **`toEqual` and `undefined`.** Jasmine treats `{ a: undefined }` and `{}` as
  different; Vitest's `toEqual` does not. Use `toStrictEqual` where it matters.
- **`toBeCloseTo`.** Both use `10^-digits / 2` as the tolerance, so existing
  precision arguments carry over unchanged.
- **File isolation.** Vitest isolates each file in its own worker, so global
  state no longer leaks between files. Within a file, caches such as
  `clearCountryDataCache()` still need their `afterEach`.
- **Order.** Jasmine randomizes; keep `sequence.shuffle` so order-dependent tests
  are still caught. Vitest prints the seed on failure.

## Risks

- **Vite 8 / Rolldown.** The spike built cleanly, but run the dev server and
  production build manually in commit 1 (the proxy list in `vite.config.ts` is
  load-bearing and was not exercised by the spike).
- **antd under jsdom** (commit 9) is the largest unknown. Impact Explorer already
  runs antd 6 under jsdom with the setup in `src/test-setup.ts`; reuse it before
  inventing new stubs.
- **jest-dom 8 vs Impact Explorer's 7.** If jest-dom 8 misbehaves with Vitest 5,
  fall back to `^7.0.1` for parity and note it in the commit.
- **Spec-count drift.** Account for every difference from 431 specs at commits 7
  to 10 rather than assuming it is benign.

## Acceptance criteria

- `npm run check-all` passes from a clean `npm ci`.
- No references to Jasmine, `tsx`, `registerHooks` or `test_browser_globals`
  remain in code, scripts, ESLint config or READMEs.
- `npm test` starts Vitest in watch mode, `npm run test:run` exits 0, and
  `npm run test:ui` opens the UI.
- Test conventions match Impact Explorer: Vitest globals, jsdom, Testing Library,
  `vi.*` mocks, the shared `no-focused-tests` ESLint rule.
- The migrated suite covers everything the Jasmine suite did, with no removed or
  weakened assertions.

## Follow-ups

- Impact Explorer's tsconfig layout: `tsconfig.app.json` / `tsconfig.node.json`
  with project references, `tsc -b`, a `type-check` script name (here
  `typecheck`), ES2022 target, and the stricter flags (`verbatimModuleSyntax`,
  `erasableSyntaxOnly`, `noUncheckedSideEffectImports`, `moduleDetection: force`).
  This needs source changes such as `import type`, so it deserves its own plan.
  It would also let `vite.config.ts` and `vitest.config.ts` be type-checked, which
  neither is today.
- Husky pre-commit hook (`prepare: husky` in Impact Explorer).
- `@vitest/coverage-v8` and a coverage threshold.
- Replace the remaining structural component assertions with Testing Library
  queries as components change.
