import { WebMercatorViewport } from '@deck.gl/core';
import { describe, expect, it } from 'vitest';
import {
  computeBoundsCameraTarget,
  computeCameraTarget,
  INITIAL_ZOOM,
} from './dashboard_camera_utils';
import { DEFAULT_VIEW_BOUNDS } from './dashboard_defaults';

describe('computeCameraTarget', () => {
  it('fits a counter-clockwise polygon using its vertex bounds', () => {
    const polygon = {
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [-10, 0],
            [10, 0],
            [10, 10],
            [-10, 10],
            [-10, 0],
          ],
        ],
      },
    };

    const target = computeCameraTarget([polygon], { width: 900, height: 600 }, 50);

    expect(target).not.toBeNull();
    expect(target!.longitude).toBeCloseTo(0, 3);
    expect(target!.latitude).toBeCloseTo(5, 0);
    expect(target!.zoom).toBeGreaterThanOrEqual(INITIAL_ZOOM);
    expect(target!.zoom).toBeLessThanOrEqual(7);
  });

  it('centers fitted features in the viewport area to the right of a left inset', () => {
    const polygon = {
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [-10, 0],
            [10, 0],
            [10, 10],
            [-10, 10],
            [-10, 0],
          ],
        ],
      },
    };
    const viewportSize = { width: 900, height: 600 };
    const leftInset = 200;
    const target = computeCameraTarget([polygon], viewportSize, 50, leftInset);

    expect(target).not.toBeNull();
    const projectedCenter = new WebMercatorViewport({
      ...viewportSize,
      ...target!,
    }).project([0, 5]);
    expect(projectedCenter[0]).toBeCloseTo((leftInset + viewportSize.width) / 2, 0);
  });

  it('centers antimeridian-crossing bounds around the dateline', () => {
    const fijiLike = {
      type: 'Feature',
      geometry: {
        type: 'MultiPolygon',
        coordinates: [
          [
            [
              [175, -18],
              [179, -18],
              [179, -16],
              [175, -16],
            ],
          ],
          [
            [
              [-179, -18],
              [-175, -18],
              [-175, -16],
              [-179, -16],
            ],
          ],
        ],
      },
    };

    const target = computeCameraTarget([fijiLike], { width: 900, height: 600 }, 50);

    expect(target).not.toBeNull();
    expect(Math.abs(target!.longitude)).toBeGreaterThan(170);
    expect(target!.latitude).toBeCloseTo(-17, 0);
  });

  it('normalizes longitude to [-180, 180] for asymmetric antimeridian-crossing bounds', () => {
    const asymmetricAntimeridian = {
      type: 'Feature',
      geometry: {
        type: 'MultiPolygon',
        coordinates: [
          [
            [
              [178, -18],
              [180, -18],
              [180, -16],
              [178, -16],
            ],
          ],
          [
            [
              [-180, -18],
              [-174, -18],
              [-174, -16],
              [-180, -16],
            ],
          ],
        ],
      },
    };

    const target = computeCameraTarget([asymmetricAntimeridian], { width: 900, height: 600 }, 50);

    expect(target).not.toBeNull();
    expect(target!.longitude).toBeGreaterThanOrEqual(-180);
    expect(target!.longitude).toBeLessThanOrEqual(180);
    expect(target!.longitude).toBeCloseTo(-178, 1);
  });

  it('returns null for invalid viewport dimensions or empty features', () => {
    expect(computeCameraTarget([], { width: 900, height: 600 }, 50)).toBeNull();
    expect(computeCameraTarget([], { width: 0, height: 600 }, 50)).toBeNull();
    expect(
      computeCameraTarget([{ type: 'Feature' }], { width: 900, height: 600 }, 50, 800)
    ).toBeNull();
  });

  it('returns null when padding leaves no inner viewport area', () => {
    const polygon = {
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [-10, 0],
            [10, 0],
            [10, 10],
            [-10, 10],
            [-10, 0],
          ],
        ],
      },
    };

    expect(computeCameraTarget([polygon], { width: 320, height: 320 }, 160)).toBeNull();
    expect(computeCameraTarget([polygon], { width: 400, height: 200 }, 100)).toBeNull();
  });
});

describe('computeBoundsCameraTarget', () => {
  it('frames all of the default Europe bounds inside the viewport', () => {
    const viewportSize = { width: 1400, height: 760 };
    const target = computeBoundsCameraTarget(DEFAULT_VIEW_BOUNDS, viewportSize, 20);

    expect(target).not.toBeNull();
    const viewport = new WebMercatorViewport({ ...viewportSize, ...target! });
    const [[west, south], [east, north]] = DEFAULT_VIEW_BOUNDS;
    for (const corner of [
      [west, south],
      [west, north],
      [east, north],
      [east, south],
    ]) {
      const [x, y] = viewport.project(corner);
      expect(x).toBeGreaterThanOrEqual(-1e-6);
      expect(x).toBeLessThanOrEqual(viewportSize.width + 1e-6);
      expect(y).toBeGreaterThanOrEqual(-1e-6);
      expect(y).toBeLessThanOrEqual(viewportSize.height + 1e-6);
    }
    // Zoomed in to Europe, not left at the whole-world minimum.
    expect(target!.zoom).toBeGreaterThan(INITIAL_ZOOM);
  });
});

describe('computeCameraTarget minSpanDegrees', () => {
  const box = (west: number, south: number, east: number, north: number) => ({
    type: 'Feature',
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [west, south],
          [west, north],
          [east, north],
          [east, south],
          [west, south],
        ],
      ],
    },
  });
  const size = { width: 1200, height: 700 };

  it('widens small bounds around their centre to the minimum span', () => {
    const small = computeCameraTarget([box(6, 46, 10, 48)], size, 30, 0, {
      minSpanDegrees: { lon: 18, lat: 12 },
    });
    const spanSized = computeCameraTarget([box(-1, 41, 17, 53)], size, 30);

    expect(small).not.toBeNull();
    expect(small!.longitude).toBeCloseTo(8, 3);
    expect(small!.zoom).toBeCloseTo(spanSized!.zoom, 6);
  });

  it('leaves bounds already larger than the minimum span alone', () => {
    const large = box(-125, 25, -65, 49);
    expect(
      computeCameraTarget([large], size, 30, 0, { minSpanDegrees: { lon: 18, lat: 12 } })
    ).toEqual(computeCameraTarget([large], size, 30));
  });
});

describe('computeCameraTarget centring beside the metrics column', () => {
  const box = (west: number, south: number, east: number, north: number) => ({
    type: 'Feature',
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [west, south],
          [west, north],
          [east, north],
          [east, south],
          [west, south],
        ],
      ],
    },
  });

  // A large desktop map with the metrics column over its left half.
  const size = { width: 2560, height: 1310 };
  const inset = 1280;
  const padding = 100;

  it.each([
    ['small (zoom capped)', box(6, 45.8, 10.5, 47.9)],
    ['country sized', box(-8, 39, 9.8, 51.1)],
  ])('puts a %s area in the middle of the open map', (_label, feature) => {
    const target = computeCameraTarget([feature], size, padding, inset);
    expect(target).not.toBeNull();
    const viewport = new WebMercatorViewport({ ...size, ...target! });
    const [[west, south], [east, north]] = [
      feature.geometry.coordinates[0][0],
      feature.geometry.coordinates[0][2],
    ];
    const [x1, y1] = viewport.project([west, north]);
    const [x2, y2] = viewport.project([east, south]);
    const openCentreX = inset + padding + (size.width - inset - 2 * padding) / 2;
    expect((x1 + x2) / 2).toBeCloseTo(openCentreX, 0);
    expect((y1 + y2) / 2).toBeCloseTo(size.height / 2, 0);
  });
});
