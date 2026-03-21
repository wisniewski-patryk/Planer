import { useScheduleStore } from '../../store';
import type { LoadWarning } from '../../types';
import type { ZoomLevel } from '../GanttView/zoomLevels';
import { ZOOM_LEVELS, ZOOM_LEVEL_LABELS } from '../GanttView/zoomLevels';

interface Props {
  zoomLevel: ZoomLevel;
  onZoomChange: (level: ZoomLevel) => void;
  onLoadWarnings: (warnings: LoadWarning[]) => void;
  onError: (message: string) => void;
  onAddJob: () => void;
  onOpenStations: () => void;
  onOpenProjects: () => void;
}

export function Toolbar({
  zoomLevel,
  onZoomChange,
  onLoadWarnings,
  onError,
  onAddJob,
  onOpenStations,
  onOpenProjects,
}: Props) {
  const loadSchedule = useScheduleStore((s) => s.loadSchedule);
  const saveSchedule = useScheduleStore((s) => s.saveSchedule);
  const undo = useScheduleStore((s) => s.undo);
  const redo = useScheduleStore((s) => s.redo);
  const past = useScheduleStore((s) => s.past);
  const future = useScheduleStore((s) => s.future);

  async function handleLoad() {
    try {
      const warnings = await loadSchedule();
      if (warnings.length > 0) onLoadWarnings(warnings);
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        onError(err.message);
      }
    }
  }

  async function handleSave() {
    try {
      await saveSchedule();
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        onError(err.message);
      }
    }
  }

  return (
    <nav className="navbar navbar-expand bg-dark navbar-dark px-3 py-1 flex-shrink-0">
      <span className="navbar-brand me-4" style={{ fontSize: 15, fontWeight: 600 }}>
        Production Planner
      </span>

      <div className="d-flex gap-2 align-items-center flex-wrap">
        <button className="btn btn-sm btn-outline-light" onClick={handleLoad}>
          📂 Load
        </button>
        <button className="btn btn-sm btn-outline-light" onClick={handleSave}>
          💾 Save
        </button>

        <div className="vr mx-1" style={{ borderColor: '#6c757d' }} />

        <button className="btn btn-sm btn-outline-light" onClick={onAddJob}>
          + Add Job
        </button>
        <button className="btn btn-sm btn-outline-light" onClick={onOpenStations}>
          Stations
        </button>
        <button className="btn btn-sm btn-outline-light" onClick={onOpenProjects}>
          Projects
        </button>

        <div className="vr mx-1" style={{ borderColor: '#6c757d' }} />

        <button
          className="btn btn-sm btn-outline-light"
          onClick={undo}
          disabled={past.length === 0}
          title="Undo (Ctrl+Z)"
        >
          ↩ Undo
        </button>
        <button
          className="btn btn-sm btn-outline-light"
          onClick={redo}
          disabled={future.length === 0}
          title="Redo (Ctrl+Y)"
        >
          ↪ Redo
        </button>

        <div className="vr mx-1" style={{ borderColor: '#6c757d' }} />

        <div className="btn-group btn-group-sm" role="group" aria-label="Zoom level">
          {ZOOM_LEVELS.map((level) => (
            <button
              key={level}
              type="button"
              className={`btn ${zoomLevel === level ? 'btn-light' : 'btn-outline-light'}`}
              onClick={() => onZoomChange(level)}
            >
              {ZOOM_LEVEL_LABELS[level]}
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
}
