import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: false,
    setupFiles: ['./tests/test-setup.ts'],
    include: [
      'utils/metric_formatters/metric_formatters.test.ts',
      'utils/opportunity_scale/opportunity_scale.test.ts',
      'utils/geo_raster/geo_raster_utils.test.ts',
      'utils/temporal_heatmap_model/temporal_heatmap_model.test.ts',
      'components/RegionalFilterDrawer/RegionalFilterDrawer.test.ts',
      'components/YoYSeriesPopup/YoYSeriesPopup.test.ts',
      'components/CountryRankingsPopup/CountryRankingsPopup.test.ts',
      'utils/dashboard_geo/dashboard_geo_utils.test.ts',
      'utils/country_metadata/country_metadata.test.ts',
      'components/MetricsPanelWidgets/MetricsPanelWidgets.test.ts',
      'components/MetricsPanelWidgets/MetricsPanelWidgets.render.test.tsx',
    ],
    passWithNoTests: true,
    restoreMocks: true,
    sequence: {
      shuffle: true,
    },
  },
});
