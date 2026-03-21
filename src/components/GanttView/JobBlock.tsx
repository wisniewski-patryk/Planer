import { memo, useRef } from 'react';
import { useDraggable, useDndMonitor } from '@dnd-kit/core';
import { useScheduleStore } from '../../store';
import type { Job, Project } from '../../types';

export const ROW_HEIGHT_PX = 48;
export const BLOCK_VERTICAL_PADDING_PX = 4;

const toggleBtnStyle = (active: boolean): React.CSSProperties => ({
  background: active ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.20)',
  border: 'none',
  color: 'white',
  borderRadius: 3,
  fontSize: 10,
  lineHeight: 1,
  padding: '2px 4px',
  cursor: 'pointer',
  opacity: active ? 1 : 0.6,
});

interface Props {
  job: Job;
  project: Project | undefined;
  /** 1-based column index within the current viewport window. */
  gridCol: number;
  /** Number of columns to span within the current viewport window (may be clamped for edge jobs). */
  gridSpan: number;
  cellWidthPx: number;
  onEdit: (job: Job) => void;
}

export const JobBlock = memo(function JobBlock({
  job,
  project,
  gridCol,
  gridSpan,
  cellWidthPx,
  onEdit,
}: Props) {
  const removeJob = useScheduleStore((s) => s.removeJob);
  const updateJob = useScheduleStore((s) => s.updateJob);

  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: job.id,
    data: { job },
  });

  // @dnd-kit fires a click event after drag release; suppress it.
  const didDragRef = useRef(false);
  useDndMonitor({
    onDragStart({ active }) {
      if (active.id === job.id) didDragRef.current = true;
    },
  });

  const blockWidthPx = job.durationHours * cellWidthPx;
  const backgroundColor = project?.color ?? '#6c757d';

  function handleClick() {
    if (didDragRef.current) {
      didDragRef.current = false;
      return;
    }
    onEdit(job);
  }

  function handleDelete(e: React.MouseEvent) {
    e.stopPropagation();
    if (window.confirm(`Delete "${job.name}"?`)) {
      removeJob(job.id);
    }
  }

  function handleToggleCnc(e: React.MouseEvent) {
    e.stopPropagation();
    updateJob(job.id, { cncProgramReady: !job.cncProgramReady });
  }

  function handleToggleMaterial(e: React.MouseEvent) {
    e.stopPropagation();
    updateJob(job.id, { materialReady: !job.materialReady });
  }

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className="rounded d-flex align-items-center overflow-hidden"
      style={{
        gridColumn: `${gridCol} / span ${gridSpan}`,
        marginTop: BLOCK_VERTICAL_PADDING_PX,
        marginBottom: BLOCK_VERTICAL_PADDING_PX,
        backgroundColor,
        opacity: isDragging ? 0.25 : 0.88,
        cursor: isDragging ? 'grabbing' : 'grab',
        userSelect: 'none',
        boxSizing: 'border-box',
        padding: '0 6px',
        zIndex: 1,
        touchAction: 'none',
        minWidth: 0,
      }}
      title={`${job.name} — ${job.durationHours}h`}
      onClick={handleClick}
    >
      {blockWidthPx >= 24 && (
        <span
          className="text-white text-truncate"
          style={{ fontSize: 11, lineHeight: 1, fontWeight: 500, flex: 1, minWidth: 0 }}
        >
          {job.name}
        </span>
      )}

      {blockWidthPx >= 60 && (
        <span className="ms-auto d-flex gap-1 flex-shrink-0 align-items-center">
          <button
            onPointerDown={(e) => e.stopPropagation()}
            onClick={handleToggleCnc}
            style={toggleBtnStyle(job.cncProgramReady)}
            title={job.cncProgramReady ? 'CNC program ready (click to unset)' : 'CNC program not ready (click to set)'}
          >
            ✓
          </button>
          <button
            onPointerDown={(e) => e.stopPropagation()}
            onClick={handleToggleMaterial}
            style={toggleBtnStyle(job.materialReady)}
            title={job.materialReady ? 'Material ready (click to unset)' : 'Material not ready (click to set)'}
          >
            📦
          </button>
          <button
            onPointerDown={(e) => e.stopPropagation()}
            onClick={handleDelete}
            style={{
              background: 'rgba(0,0,0,0.3)',
              border: 'none',
              color: 'white',
              borderRadius: 3,
              fontSize: 10,
              lineHeight: 1,
              padding: '2px 5px',
              cursor: 'pointer',
              marginLeft: 2,
            }}
            title="Delete job"
          >
            ×
          </button>
        </span>
      )}
    </div>
  );
});
