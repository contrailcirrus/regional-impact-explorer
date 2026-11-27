# Synthetic dev dataset plan

## Goal and scope

Let the dashboard run offline against an invented dataset that gives every UI
surface data, so it can be browser-tested without a live API (and, later,
automated). It came out of the Ant Design migration planning (see
[antd-migration.md](./antd-migration.md)), which no longer depends on it.

This is its own change: Python/dev tooling only, no UI changes.

Out of scope:

- Automated browser (Playwright) tests; this dataset would make them easy to
  add afterwards.
- Changing server behavior.

## Decision: synthetic data, not a recording

Run the real server on an extended synthetic dataset; do not record real API
responses.

- This repo is public and [testdata_fixture.py](../../../server/testdata_fixture.py)
  forbids pipeline values, so a recording could not be committed. A local
  gitignored recording would be per-developer and unusable in CI.
- The UI calls about a dozen endpoint shapes (year, country/FIR, metric, GWP,
  gzipped float16 grids with an `X-Grid-Meta` header, boundary GeoJSON), so a
  URL-keyed recording breaks as soon as you click something it did not capture.
- A local, gitignored recording of real responses remains fine for personal
  realism checks; it is just not part of this plan, and nothing derived from
  pipeline output is committed.

## Current state (verified)

- Locally the UI cannot load anything without a backend: `/years` returns 500.
- The server's tests already build an invented dataset (`build_fixture()` in
  [testdata_fixture.py](../../../server/testdata_fixture.py): years 2022-2025, 9
  countries, FIRs, temporal bundles for CH and DE only, 496 KB). It is
  JSON-only: no boundary GeoJSON and no grids.
- Checked by writing that fixture to a temp directory, running the real server
  on it (Python 3.11 venv; the system Python 3.10 is too old) and pointing the
  Vite dev server at it with `CONTRAILS_BACKEND_ORIGIN`:
  - It already renders the dashboard: the three dropdowns, metric cards,
    YoY/rank badges, legend, and the YoY popup with its chart and close button.
  - `/countries/{year}.json`, `/firs/{year}.json` and `/grid/.../meta` return
    404 and `/grid/{year}/availability` reports no grids. The UI handles this
    with its "No Data" banner, but the map boundaries, density colorbar,
    timeline scrubber/track and grid loading overlay are not exercised.
  - The heatmap is empty for the default country (US), which has no temporal
    bundle.
- `server/` deliberately does not import `data_extraction/` or numpy, and only
  `common*`/`server*` are installed into host apps (see `pyproject.toml`).
  numpy is in the `pipeline` extra.

## Steps

1. **Boundaries:** write `countries.geojson` and `firs.geojson` into each run
   directory with invented polygons for the fixture entities, reusing
   `make_country_feature` / `write_test_countries_geojson` /
   `write_test_firs_geojson` in
   [test_fixtures.py](../../../data_extraction/test_fixtures.py). Their `iso_a2`
   and `fir_id` values must match the fixture rows (the UI joins on them; check
   the properties `dashboard_geo_utils.ts` reads).
2. **Grids:** write `grid_meta.json` and invented float16 `*.bin.gz` grids with
   the pipeline's own encoder (`grid_publish.publish_grid_artifacts`,
   `write_shared_grid_meta`; prefixes are listed in the
   [server README](../../../server/README.md)). Use a small global grid (e.g.
   72x36); below 3600x1800 no LOD pyramids are written and the server falls
   back to full resolution. Publish grids for all years but one so both the
   grid and the "No Data" states can be exercised.
3. **Temporal data:** non-trivial invented 24x12 matrices for the default
   country (US) and at least one FIR, so the heatmap renders by default.
4. **Layout stress:** a few invented entities with a very long name and null
   population/GHG values, to surface clipping and overflow.
5. **Generator:** one entry point, `python -m <module> <out_dir>`, that writes
   `build_fixture()` plus the artifacts above. Keep it outside `server/` and
   `common/` (see the last point of current state). The generator needs numpy
   and the `data_extraction` imports (the `pipeline` extra, which also pulls in
   Apache Beam; check whether a lighter subset suffices, and write the
   boundaries directly if importing `test_fixtures` is too heavy); running the
   server on its output needs none of that. Keep `build_fixture()` unchanged by
   default (or add opt-in parameters): `server_test` depends on its row order
   and rank counts.
6. **Tests and docs:** a pytest that generates the dataset to a temp directory
   and checks `/years`, `/grid/{year}/availability` and the `.json` boundary
   routes through the server's test client; a short "run against the synthetic
   dataset" section in the server README and in the "Development" section of
   the UI [README.md](../../README.md).

Running it needs Python 3.11+ (`uv venv --python 3.11`, then
`uv pip install -e '.[pipeline]'`):

```bash
python -m <module> /tmp/rie-data
REGIONAL_CONTRAILS_DATASET=example_dataset REGIONAL_CONTRAILS_DATA_DIR=/tmp/rie-data \
  python -m server.server          # serves on :9090
CONTRAILS_BACKEND_ORIGIN=http://127.0.0.1:9090 npm run dev   # in ui/
```

## Completion criteria

- The generator, its pytest and the docs are merged; `pytest` passes.
- With the dev server pointed at the generated dataset, the dashboard shows
  boundaries, the density colorbar and timeline (in a year with grids), the
  "No Data" state (in the year without), a populated heatmap for US, and no
  clipping for the layout-stress entities.

## Main risks

- **Fixture coverage:** invented data will not show real-data edge cases, and
  boundary identifiers that do not match the fixture rows silently fail to
  highlight.
- **Dependencies:** the generator pulls in `data_extraction` imports; keep them
  out of the server's runtime path and out of the installed packages.
- **Fixture coupling:** `server_test` depends on `build_fixture()`'s row order
  and rank counts, so extend it only through the generator or opt-in
  parameters.
