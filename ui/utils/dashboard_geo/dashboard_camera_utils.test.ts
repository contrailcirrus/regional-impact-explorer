import { WebMercatorViewport } from '@deck.gl/core';
import { describe, expect, it } from 'vitest';
import { computeCameraTarget, INITIAL_ZOOM } from './dashboard_camera_utils';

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
