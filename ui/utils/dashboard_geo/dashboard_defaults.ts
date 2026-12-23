/**
 * What the dashboard shows before the user picks anything: no country or FIR
 * selected, with the map framed on all of Europe.
 */

/**
 * `[[west, south], [east, north]]` framed on load: Europe from Iceland to
 * Turkey, down through North Africa.
 */
export const DEFAULT_VIEW_BOUNDS: readonly [readonly [number, number], readonly [number, number]] =
  [
    [-25, 27],
    [45, 71],
  ];

/**
 * Padding around `DEFAULT_VIEW_BOUNDS`, as a fraction of the smaller viewport
 * side. Smaller than the padding around a selected FIR, since the bounds are
 * already the frame we want.
 */
export const DEFAULT_VIEW_PADDING_RATIO = 0.03;

/**
 * Latitude limit, in degrees north or south, of the initial frame around a
 * country's FIRs. Some FIRs reach the poles (Canada's, Australia's), which a
 * web-Mercator map cannot frame; beyond about 75 degrees the map would zoom
 * out to the whole world.
 */
export const INITIAL_FRAMING_MAX_LATITUDE = 75;

/**
 * Smallest area, in degrees, the initial frame around a country's FIRs
 * covers: about the extent of France's FIRs (18 x 12 degrees). Smaller
 * countries (Switzerland's one FIR is about 5 x 2 degrees) open at about the
 * zoom France does, with their neighbours in view, instead of zoomed in close.
 */
export const INITIAL_FRAMING_MIN_SPAN_DEGREES = { lon: 18, lat: 12 } as const;

/** Picker label and metrics-panel prompt shown while nothing is selected. */
export const NO_SELECTION_TEXT = 'Select a country or FIR';
