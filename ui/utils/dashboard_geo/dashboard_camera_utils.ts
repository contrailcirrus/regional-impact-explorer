import { WebMercatorViewport, type MapViewState } from '@deck.gl/core';
import * as d3 from 'd3';
import {
  computeAntimeridianSafeBounds,
  computeAntimeridianSafeCentroid,
  normalizeLongitude,
} from './dashboard_geo_utils';

export const INITIAL_ZOOM = 1.3;

const MIN_CAMERA_ZOOM = INITIAL_ZOOM;
const MAX_CAMERA_ZOOM = 7;

export type CameraViewportSize = {
  readonly width: number;
  readonly height: number;
};

export type CameraTarget = Pick<MapViewState, 'longitude' | 'latitude' | 'zoom'>;

export function computeCameraTarget(
  features: readonly unknown[],
  viewportSize: CameraViewportSize,
  padding: number,
  leftInset = 0
): CameraTarget | null {
  if (
    features.length === 0 ||
    !Number.isFinite(viewportSize.width) ||
    !Number.isFinite(viewportSize.height) ||
    viewportSize.width <= 0 ||
    viewportSize.height <= 0 ||
    !Number.isFinite(padding) ||
    padding < 0 ||
    !Number.isFinite(leftInset) ||
    leftInset < 0 ||
    leftInset + padding * 2 >= viewportSize.width ||
    padding * 2 >= viewportSize.height
  ) {
    return null;
  }

  const featureCollection = { type: 'FeatureCollection', features };
  const bounds = computeAntimeridianSafeBounds(featureCollection);
  const centroid = computeAntimeridianSafeCentroid(featureCollection, d3.geoCentroid);
  if (!bounds || !centroid) return null;

  const [[west, south], [rawEast, north]] = bounds;
  const east = west > rawEast ? rawEast + 360 : rawEast;
  const viewport = new WebMercatorViewport({
    width: viewportSize.width,
    height: viewportSize.height,
    longitude: centroid[0],
    latitude: centroid[1],
    zoom: INITIAL_ZOOM,
  }).fitBounds(
    [
      [west, south],
      [east, north],
    ],
    {
      padding: {
        top: padding,
        right: padding,
        bottom: padding,
        left: padding + leftInset,
      },
    }
  );

  return {
    longitude: normalizeLongitude(viewport.longitude),
    latitude: viewport.latitude,
    zoom: Math.max(MIN_CAMERA_ZOOM, Math.min(MAX_CAMERA_ZOOM, viewport.zoom)),
  };
}
