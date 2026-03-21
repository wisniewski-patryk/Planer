import { addHours, format, startOfHour } from 'date-fns';
import { labelIntervalHours } from './ganttLayout';

export const TIME_AXIS_HEIGHT_PX = 36;

interface Props {
  visibleStart: Date;
  visibleEnd: Date;
  cellWidthPx: number;
  /** First hour of the rendered window, 0-based offset from visibleStart. */
  windowStartHour: number;
  /** Number of grid columns in the rendered window. */
  windowCols: number;
  /** Pixel width of the left spacer (hours before the window). */
  spacerLeftPx: number;
  /** Pixel width of the right spacer (hours after the window). */
  spacerRightPx: number;
}

export function TimeAxisHeader({
  visibleStart,
  visibleEnd,
  cellWidthPx,
  windowStartHour,
  windowCols,
  spacerLeftPx,
  spacerRightPx,
}: Props) {
  const intervalHours = labelIntervalHours(cellWidthPx);

  const ticks: { column: number; label: string; isMidnight: boolean }[] = [];
  const alignedStart = startOfHour(visibleStart);
  const windowStart = addHours(alignedStart, windowStartHour);

  let cursor = windowStart;
  let col = 1; // 1-based within the window grid

  while (cursor <= visibleEnd && col <= windowCols) {
    const hourOfDay = cursor.getHours();
    const isMidnight = hourOfDay === 0;
    if (hourOfDay % intervalHours === 0) {
      const label = isMidnight ? format(cursor, 'MMM d') : format(cursor, 'HH:mm');
      ticks.push({ column: col, label, isMidnight });
    }
    cursor = addHours(cursor, 1);
    col++;
  }

  const totalWidthPx = spacerLeftPx + windowCols * cellWidthPx + spacerRightPx;

  return (
    <div
      className="border-bottom bg-light"
      style={{
        display: 'flex',
        height: TIME_AXIS_HEIGHT_PX,
        width: totalWidthPx,
        position: 'sticky',
        top: 0,
        zIndex: 10,
      }}
    >
      <div style={{ width: spacerLeftPx, flexShrink: 0 }} />

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${windowCols}, var(--cell-width, ${cellWidthPx}px))`,
          flexShrink: 0,
        }}
      >
        {ticks.map((tick) => (
          <div
            key={tick.column}
            style={{
              gridColumn: tick.column,
              position: 'relative',
              overflow: 'visible',
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: 1,
                height: tick.isMidnight ? 12 : 6,
                backgroundColor: tick.isMidnight ? '#495057' : '#adb5bd',
              }}
            />
            <span
              style={{
                position: 'absolute',
                top: tick.isMidnight ? 12 : 6,
                left: 0,
                transform: 'translateX(-50%)',
                fontSize: tick.isMidnight ? 11 : 10,
                fontWeight: tick.isMidnight ? 600 : 400,
                color: tick.isMidnight ? '#212529' : '#6c757d',
                whiteSpace: 'nowrap',
              }}
            >
              {tick.label}
            </span>
          </div>
        ))}
      </div>

      <div style={{ width: spacerRightPx, flexShrink: 0 }} />
    </div>
  );
}
