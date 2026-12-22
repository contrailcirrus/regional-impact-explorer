/**
 * What the dashboard shows before the user picks anything: FIR Paris selected,
 * with the map framed on all of Europe rather than zoomed to that FIR.
 */

/** ISO alpha-2 code of the country selected on load. */
export const DEFAULT_COUNTRY = 'FR';

/** `fir_id` of the FIR selected on load; it must belong to `DEFAULT_COUNTRY`. */
export const DEFAULT_FIR_ID = 'LFFF_PARIS';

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
 * True for a camera target the map would fly to for the default selection
 * alone (the default country, its FIRs, or the default FIR). The map holds the
 * Europe frame instead of flying to these until the user changes the view.
 * `targetKey` is `<country>:COUNTRY`, `<country>:FIR` or
 * `<country>:FIR:<fir_id>,...`.
 */
export function isDefaultSelectionCameraKey(targetKey: string): boolean {
  const key = targetKey.toUpperCase();
  return (
    key === `${DEFAULT_COUNTRY}:COUNTRY` ||
    key === `${DEFAULT_COUNTRY}:FIR` ||
    key === `${DEFAULT_COUNTRY}:FIR:${DEFAULT_FIR_ID}`
  );
}
