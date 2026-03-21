import { parseISO, differenceInHours } from 'date-fns';

/** Hours between visibleStart and date. 0-based column offset into the grid. */
export function hourOffset(date: Date, visibleStart: Date): number {
  return differenceInHours(date, visibleStart);
}

/** 1-based CSS Grid column index for a job's start position. */
export function jobStartColumn(startTime: string, visibleStart: Date): number {
  return hourOffset(parseISO(startTime), visibleStart) + 1;
}

/** Number of grid columns a job occupies. Equals durationHours exactly. */
export function jobSpan(durationHours: number): number {
  return durationHours;
}

/** Convert a drag pixel delta to whole hours. cellWidthPx = value of --cell-width. */
export function deltaToHours(deltaPx: number, cellWidthPx: number): number {
  return Math.round(deltaPx / cellWidthPx);
}

/** Total number of grid columns for the visible window. */
export function totalGridColumns(visibleStart: Date, visibleEnd: Date): number {
  return differenceInHours(visibleEnd, visibleStart);
}

// ---------------------------------------------------------------------------
// Time-axis label density — how often to place a label given the cell width.
// cellWidthPx is the runtime value of the --cell-width CSS variable (px/hour).
// ---------------------------------------------------------------------------

export const HOUR_TICK_THRESHOLDS: { minCellWidthPx: number; labelEveryNHours: number }[] = [
  { minCellWidthPx: 80, labelEveryNHours: 1 },
  { minCellWidthPx: 40, labelEveryNHours: 2 },
  { minCellWidthPx: 20, labelEveryNHours: 4 },
  { minCellWidthPx: 10, labelEveryNHours: 8 },
  { minCellWidthPx: 5,  labelEveryNHours: 24 },
  { minCellWidthPx: 0,  labelEveryNHours: 48 },
];

export function labelIntervalHours(cellWidthPx: number): number {
  return (
    HOUR_TICK_THRESHOLDS.find((t) => cellWidthPx >= t.minCellWidthPx)?.labelEveryNHours ?? 48
  );
}
