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

/** Optional limits on the area `computeCameraTarget` frames. */
export interface CameraFitOptions {
  /** Bounds beyond this latitude, north or south, are cut off. */
  readonly maxAbsLatitude?: number;
  /**
   * Smallest area to frame, in degrees: narrower or shorter bounds are widened
   * around their centre to this size. This caps how far small features zoom
   * in.
   */
  readonly minSpanDegrees?: { readonly lon: number; readonly lat: number };
}

/** Widens `[min, max]` around its centre to at least `minSpan`. */
function widenToSpan(min: number, max: number, minSpan: number): [number, number] {
  if (!(max - min < minSpan)) return [min, max];
  const centre = (min + max) / 2;
  return [centre - minSpan / 2, centre + minSpan / 2];
}

export function computeCameraTarget(
  features: readonly unknown[],
  viewportSize: CameraViewportSize,
  padding: number,
  leftInset = 0,
  { maxAbsLatitude = 90, minSpanDegrees }: CameraFitOptions = {}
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

  const [[rawWest, rawSouth], [rawEast, rawNorth]] = bounds;
  const [west, east] = widenToSpan(
    rawWest,
    rawWest > rawEast ? rawEast + 360 : rawEast,
    minSpanDegrees?.lon ?? 0
  );
  const [wideSouth, wideNorth] = widenToSpan(rawSouth, rawNorth, minSpanDegrees?.lat ?? 0);
  const south = Math.max(-maxAbsLatitude, Math.min(maxAbsLatitude, wideSouth));
  const north = Math.max(-maxAbsLatitude, Math.min(maxAbsLatitude, wideNorth));
  if (north <= south) return null;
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

  // `fitBounds` centres the bounds in the padded area at its own zoom. When
  // that zoom is clamped (small FIRs hit MAX_CAMERA_ZOOM), the centre offset it
  // applied for the left inset no longer matches, and the bounds drift toward
  // the metrics column. Re-centre at the clamped zoom: put the bounds' centre
  // at the centre of the padded area.
  const zoom = Math.max(MIN_CAMERA_ZOOM, Math.min(MAX_CAMERA_ZOOM, viewport.zoom));
  const { width, height } = viewportSize;
  const padLeft = padding + leftInset;
  const targetX = padLeft + (width - padLeft - padding) / 2;
  const targetY = height / 2;
  const atZoom = new WebMercatorViewport({
    width,
    height,
    longitude: viewport.longitude,
    latitude: viewport.latitude,
    zoom,
  });
  const [x1, y1] = atZoom.project([west, north]);
  const [x2, y2] = atZoom.project([east, south]);
  const [longitude, latitude] = atZoom.unproject([
    width / 2 + ((x1 + x2) / 2 - targetX),
    height / 2 + ((y1 + y2) / 2 - targetY),
  ]);

  return { longitude: normalizeLongitude(longitude), latitude, zoom };
}

/**
 * Camera target framing `[[west, south], [east, north]]`, with the same
 * viewport, padding and inset rules as `computeCameraTarget`.
 */
export function computeBoundsCameraTarget(
  bounds: readonly [readonly [number, number], readonly [number, number]],
  viewportSize: CameraViewportSize,
  padding: number,
  leftInset = 0
): CameraTarget | null {
  const [[west, south], [east, north]] = bounds;
  const boundsFeature = {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          // Clockwise, as d3's spherical geometry expects for an exterior
          // ring; counter-clockwise would mean the rest of the globe.
          [west, south],
          [west, north],
          [east, north],
          [east, south],
          [west, south],
        ],
      ],
    },
  };
  return computeCameraTarget([boundsFeature], viewportSize, padding, leftInset);
}
