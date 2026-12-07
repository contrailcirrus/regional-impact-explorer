const MAPBOX_STYLE = import.meta.env['VITE_MAPBOX_STYLE'] as string | undefined;
const MAPBOX_TOKEN = import.meta.env['VITE_MAPBOX_TOKEN'] as string | undefined;

export const MAPBOX_TILES_URL =
  MAPBOX_STYLE && MAPBOX_TOKEN
    ? `https://api.mapbox.com/styles/v1/${MAPBOX_STYLE}/tiles/512/{z}/{x}/{y}?access_token=${MAPBOX_TOKEN}`
    : null;

export const HAS_MAPBOX_BASEMAP_CONFIG = Boolean(MAPBOX_TILES_URL);
