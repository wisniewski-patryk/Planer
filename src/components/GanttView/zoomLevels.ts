export type ZoomLevel = '3d' | '1w' | '2w' | '1m';

export const ZOOM_LEVEL_LABELS: Record<ZoomLevel, string> = {
  '3d': '3 days',
  '1w': '1 week',
  '2w': '2 weeks',
  '1m': '1 month',
};

/** Number of days in the visible time window for each zoom level. */
export const ZOOM_LEVEL_DAYS: Record<ZoomLevel, number> = {
  '3d': 3,
  '1w': 7,
  '2w': 14,
  '1m': 30,
};

/**
 * Value of the --cell-width CSS variable (px) for each zoom level.
 * One cell = one hour. Changing this variable causes the entire CSS Grid
 * to reflow with no JS geometry recalculation.
 *
 * Values chosen to land on clean label-interval thresholds:
 *   3d → 24 px → label every 4 h
 *   1w → 12 px → label every 8 h
 *   2w →  8 px → label every 24 h
 *   1m →  4 px → label every 48 h
 */
export const ZOOM_CELL_WIDTH_PX: Record<ZoomLevel, number> = {
  '3d': 24,
  '1w': 12,
  '2w': 8,
  '1m': 4,
};

export const ZOOM_LEVELS: ZoomLevel[] = ['3d', '1w', '2w', '1m'];

export const DEFAULT_ZOOM_LEVEL: ZoomLevel = '1w';
