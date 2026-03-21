import { useRef, useLayoutEffect, useState, useEffect } from 'react';
import {
  subDays,
  addDays,
  startOfHour,
  addHours,
  parseISO,
  formatISO,
  format,
  differenceInHours,
} from 'date-fns';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
} from '@dnd-kit/core';
import type { DragStartEvent, DragMoveEvent, DragEndEvent } from '@dnd-kit/core';
import { useScheduleStore } from '../../store';
import { stationJobs } from '../../store/schedulingEngine';
import { totalGridColumns, deltaToHours } from './ganttLayout';
import type { ZoomLevel } from './zoomLevels';
import { ZOOM_LEVEL_DAYS, ZOOM_CELL_WIDTH_PX } from './zoomLevels';
import { TimeAxisHeader, TIME_AXIS_HEIGHT_PX } from './TimeAxisHeader';
import { JobBlock, ROW_HEIGHT_PX, BLOCK_VERTICAL_PADDING_PX } from './JobBlock';
import type { Job } from '../../types';

const STATION_LABEL_WIDTH_PX = 160;

/**
 * One screen width on each side of the viewport, minimum 24 h.
 * Jobs within the window are rendered as DOM nodes; all others are skipped.
 */
function computeWindow(
  scrollLeft: number,
  containerWidth: number,
  cellWidthPx: number,
  totalCols: number,
) {
  const safeContainerWidth = containerWidth || 1200;
  const bufferHours = Math.max(24, Math.ceil(safeContainerWidth / cellWidthPx));
  const windowStartHour = Math.max(0, Math.floor(scrollLeft / cellWidthPx) - bufferHours);
  const windowEndHour = Math.min(
    totalCols,
    Math.ceil((scrollLeft + safeContainerWidth) / cellWidthPx) + bufferHours,
  );
  const windowCols = Math.max(1, windowEndHour - windowStartHour);
  const spacerLeftPx = windowStartHour * cellWidthPx;
  const spacerRightPx = (totalCols - windowEndHour) * cellWidthPx;
  const totalWidthPx = totalCols * cellWidthPx;
  return { windowStartHour, windowEndHour, windowCols, spacerLeftPx, spacerRightPx, totalWidthPx };
}

interface Props {
  zoomLevel: ZoomLevel;
  onEditJob: (job: Job) => void;
}

interface DroppableRowProps {
  stationId: string;
  totalWidthPx: number;
  windowCols: number;
  spacerLeftPx: number;
  spacerRightPx: number;
  visibleStart: Date;
  cellWidthPx: number;
  isDragActive: boolean;
  children: React.ReactNode;
}

function DroppableRow({
  stationId,
  totalWidthPx,
  windowCols,
  spacerLeftPx,
  spacerRightPx,
  visibleStart,
  cellWidthPx,
  isDragActive,
  children,
}: DroppableRowProps) {
  const { setNodeRef, isOver } = useDroppable({ id: stationId });
  const [hoverX, setHoverX] = useState<number | null>(null);

  const hoveredDate =
    hoverX !== null ? addHours(visibleStart, Math.floor(hoverX / cellWidthPx)) : null;

  return (
    <div
      ref={setNodeRef}
      className="border-bottom"
      style={{
        display: 'flex',
        height: ROW_HEIGHT_PX,
        width: totalWidthPx,
        backgroundColor: isOver ? 'rgba(59,130,246,0.08)' : undefined,
        position: 'relative',
      }}
      onMouseMove={(e) => {
        if (isDragActive) return;
        const rect = e.currentTarget.getBoundingClientRect();
        setHoverX(e.clientX - rect.left);
      }}
      onMouseLeave={() => setHoverX(null)}
    >
      {/* Left spacer — fills hours before the window */}
      <div style={{ width: spacerLeftPx, flexShrink: 0 }} />

      {/* Windowed grid — only declares columns for the visible region ± 1 screen buffer */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${windowCols}, var(--cell-width))`,
          height: ROW_HEIGHT_PX,
          flexShrink: 0,
        }}
      >
        {children}
      </div>

      {/* Right spacer — fills hours after the window */}
      <div style={{ width: spacerRightPx, flexShrink: 0 }} />

      {!isDragActive && hoverX !== null && hoveredDate !== null && (
        <>
          <div
            style={{
              position: 'absolute',
              left: hoverX,
              top: 0,
              bottom: 0,
              width: 1,
              backgroundColor: 'rgba(0,0,0,0.3)',
              pointerEvents: 'none',
              zIndex: 8,
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: hoverX + 6,
              top: 4,
              backgroundColor: 'rgba(0,0,0,0.72)',
              color: '#fff',
              padding: '2px 6px',
              borderRadius: 3,
              fontSize: 11,
              pointerEvents: 'none',
              whiteSpace: 'nowrap',
              zIndex: 9,
            }}
          >
            {format(hoveredDate, 'HH:mm EEE d MMM yyyy')}
          </div>
        </>
      )}
    </div>
  );
}

export function GanttView({ zoomLevel, onEditJob }: Props) {
  const rawStations = useScheduleStore((s) => s.stations);
  const jobs = useScheduleStore((s) => s.jobs);
  const projects = useScheduleStore((s) => s.projects);
  const moveJob = useScheduleStore((s) => s.moveJob);
  const reassignJob = useScheduleStore((s) => s.reassignJob);

  const stations = [...rawStations].sort((a, b) => a.order - b.order);
  const projectMap = new Map(projects.map((p) => [p.id, p]));

  const [activeJob, setActiveJob] = useState<Job | null>(null);
  const [dragProjectedStart, setDragProjectedStart] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [nowPx, setNowPx] = useState(0);

  const cellWidthPx = ZOOM_CELL_WIDTH_PX[zoomLevel];

  const visibleStart = startOfHour(subDays(new Date(), 2));

  const minimumEnd = addDays(new Date(), ZOOM_LEVEL_DAYS[zoomLevel]);
  const latestJobEnd = jobs.reduce((max, job) => {
    const end = addHours(parseISO(job.startTime), job.durationHours);
    return end > max ? end : max;
  }, minimumEnd);
  const visibleEnd = startOfHour(addHours(latestJobEnd, 24));

  const totalCols = totalGridColumns(visibleStart, visibleEnd);

  const { windowStartHour, windowEndHour, windowCols, spacerLeftPx, spacerRightPx, totalWidthPx } =
    computeWindow(scrollLeft, containerWidth, cellWidthPx, totalCols);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  );

  useLayoutEffect(() => {
    if (!scrollRef.current) return;
    const el = scrollRef.current;

    const observer = new ResizeObserver((entries) => {
      setContainerWidth(entries[0].contentRect.width);
    });
    observer.observe(el);

    const handleScroll = () => setScrollLeft(el.scrollLeft);
    el.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      observer.disconnect();
      el.removeEventListener('scroll', handleScroll);
    };
  }, []);

  useEffect(() => {
    const nowHoursFraction =
      (new Date().getTime() - visibleStart.getTime()) / 3_600_000;
    const left = nowHoursFraction * cellWidthPx;
    setNowPx(left);

    if (scrollRef.current) {
      scrollRef.current.scrollLeft = Math.max(0, left - containerWidth / 2);
    }
  }, [cellWidthPx, containerWidth]);

  useEffect(() => {
    const interval = setInterval(() => {
      const nowHoursFraction =
        (new Date().getTime() - visibleStart.getTime()) / 3_600_000;
      setNowPx(nowHoursFraction * cellWidthPx);
    }, 60_000);
    return () => clearInterval(interval);
  }, [cellWidthPx, visibleStart]);

  function handleDragStart(event: DragStartEvent) {
    setActiveJob(event.active.data.current?.job ?? null);
    setDragProjectedStart(null);
  }

  function handleDragMove(event: DragMoveEvent) {
    const job = event.active.data.current?.job as Job | undefined;
    if (!job) return;

    const isSameStation = event.over?.id === job.stationId;
    if (isSameStation) {
      const hours = deltaToHours(event.delta.x, cellWidthPx);
      setDragProjectedStart(formatISO(addHours(parseISO(job.startTime), hours)));
    } else {
      setDragProjectedStart(null);
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveJob(null);
    setDragProjectedStart(null);
    const { active, over, delta } = event;
    if (!over) return;

    const job = active.data.current?.job as Job | undefined;
    if (!job) return;

    const targetStationId = over.id as string;

    if (targetStationId === job.stationId) {
      const hours = deltaToHours(delta.x, cellWidthPx);
      const newStart = addHours(parseISO(job.startTime), hours);
      moveJob(job.id, formatISO(newStart));
    } else {
      reassignJob(job.id, targetStationId);
    }
  }

  function handleDragCancel() {
    setActiveJob(null);
    setDragProjectedStart(null);
  }

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragMove={handleDragMove}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div
        className="d-flex flex-column flex-grow-1 overflow-hidden"
        style={{
          ['--cell-width' as string]: `${cellWidthPx}px`,
          ['--row-height' as string]: `${ROW_HEIGHT_PX}px`,
        }}
      >
        <div className="d-flex flex-grow-1 overflow-hidden">
          {/* Fixed station label column */}
          <div
            className="border-end bg-light flex-shrink-0 d-flex flex-column"
            style={{ width: STATION_LABEL_WIDTH_PX }}
          >
            {/* Corner spacer aligned to time axis header height */}
            <div
              className="border-bottom"
              style={{ height: TIME_AXIS_HEIGHT_PX, flexShrink: 0 }}
            />
            {stations.map((station) => (
              <div
                key={station.id}
                className="border-bottom d-flex align-items-center px-2 flex-shrink-0"
                style={{ height: ROW_HEIGHT_PX }}
              >
                <span
                  className="text-truncate"
                  style={{ fontSize: 12, fontWeight: 500 }}
                  title={station.name}
                >
                  {station.name}
                </span>
              </div>
            ))}
          </div>

          {/* Scrollable Gantt area */}
          <div ref={scrollRef} className="flex-grow-1 overflow-auto">
            {/* Time axis — sticky top, windowed */}
            <TimeAxisHeader
              visibleStart={visibleStart}
              visibleEnd={visibleEnd}
              cellWidthPx={cellWidthPx}
              windowStartHour={windowStartHour}
              windowCols={windowCols}
              spacerLeftPx={spacerLeftPx}
              spacerRightPx={spacerRightPx}
            />

            {/* Station rows + now indicator */}
            <div style={{ position: 'relative' }}>
              {/* Now indicator — absolute within the full-width container */}
              <div
                style={{
                  position: 'absolute',
                  left: nowPx,
                  top: 0,
                  bottom: 0,
                  width: 2,
                  backgroundColor: '#dc3545',
                  zIndex: 10,
                  pointerEvents: 'none',
                }}
              />

              {stations.map((station) => {
                const sJobs = stationJobs(jobs, station.id);
                return (
                  <DroppableRow
                    key={station.id}
                    stationId={station.id}
                    totalWidthPx={totalWidthPx}
                    windowCols={windowCols}
                    spacerLeftPx={spacerLeftPx}
                    spacerRightPx={spacerRightPx}
                    visibleStart={visibleStart}
                    cellWidthPx={cellWidthPx}
                    isDragActive={activeJob !== null}
                  >
                    {sJobs.map((job) => {
                      const absoluteStartHour = differenceInHours(
                        parseISO(job.startTime),
                        visibleStart,
                      );
                      const absoluteEndHour = absoluteStartHour + job.durationHours;

                      // Skip jobs completely outside the rendered window.
                      if (absoluteEndHour <= windowStartHour || absoluteStartHour >= windowEndHour) {
                        return null;
                      }

                      // Clamp jobs that partially overlap the left window boundary.
                      const clampedStartHour = Math.max(absoluteStartHour, windowStartHour);
                      const gridCol = clampedStartHour - windowStartHour + 1;
                      const gridSpan = Math.min(absoluteEndHour, windowEndHour) - clampedStartHour;

                      return (
                        <JobBlock
                          key={job.id}
                          job={job}
                          project={projectMap.get(job.projectId)}
                          cellWidthPx={cellWidthPx}
                          gridCol={gridCol}
                          gridSpan={gridSpan}
                          onEdit={onEditJob}
                        />
                      );
                    })}
                  </DroppableRow>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <DragOverlay>
        {activeJob ? (
          <div
            style={{
              width: activeJob.durationHours * cellWidthPx,
              height: ROW_HEIGHT_PX - BLOCK_VERTICAL_PADDING_PX * 2,
              backgroundColor: projectMap.get(activeJob.projectId)?.color ?? '#6c757d',
              opacity: 0.92,
              borderRadius: 4,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              padding: '0 8px',
              color: 'white',
              fontSize: 11,
              fontWeight: 500,
              boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
              userSelect: 'none',
              overflow: 'hidden',
            }}
          >
            <span>{activeJob.name}</span>
            {dragProjectedStart && (
              <span style={{ fontSize: 10, fontWeight: 400, opacity: 0.85, marginTop: 2 }}>
                {format(parseISO(dragProjectedStart), 'HH:mm EEE d MMM')}
              </span>
            )}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
