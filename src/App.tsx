import { useState, useEffect, useCallback } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import { Toolbar } from './components/Toolbar/Toolbar';
import { GanttView } from './components/GanttView/GanttView';
import { StationPanel } from './components/StationPanel/StationPanel';
import { ProjectPanel } from './components/ProjectPanel/ProjectPanel';
import { LoadWarningModal } from './components/modals/LoadWarningModal';
import { ErrorModal } from './components/modals/ErrorModal';
import { JobEditorModal } from './components/modals/JobEditorModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useScheduleStore } from './store';
import type { Job, LoadWarning } from './types';
import type { ZoomLevel } from './components/GanttView/zoomLevels';
import { DEFAULT_ZOOM_LEVEL } from './components/GanttView/zoomLevels';

type JobModalState =
  | null
  | { mode: 'add' }
  | { mode: 'edit'; job: Job };

type OpenPanel = 'stations' | 'projects' | null;

export default function App() {
  const [zoomLevel, setZoomLevel] = useState<ZoomLevel>(DEFAULT_ZOOM_LEVEL);
  const [loadWarnings, setLoadWarnings] = useState<LoadWarning[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [jobModal, setJobModal] = useState<JobModalState>(null);
  const [openPanel, setOpenPanel] = useState<OpenPanel>(null);

  const stations = useScheduleStore((s) => s.stations);
  const undo = useScheduleStore((s) => s.undo);
  const redo = useScheduleStore((s) => s.redo);
  const loadMockData = useScheduleStore((s) => s.loadMockData);

  const handleZoomChange = useCallback((level: ZoomLevel) => {
    setZoomLevel(level);
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      // Esc: close the topmost overlay — works even when focused on form inputs.
      if (e.key === 'Escape') {
        if (errorMessage !== null) { setErrorMessage(null); return; }
        if (loadWarnings.length > 0) { setLoadWarnings([]); return; }
        if (jobModal !== null) { setJobModal(null); return; }
        if (openPanel !== null) { setOpenPanel(null); return; }
        return;
      }

      // Keyboard shortcuts that must not fire when the user is typing.
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.ctrlKey && e.key === 'z') {
        e.preventDefault();
        undo();
      }
      if (e.ctrlKey && (e.key === 'y' || (e.shiftKey && e.key === 'z'))) {
        e.preventDefault();
        redo();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo, errorMessage, loadWarnings, jobModal, openPanel]);

  const isEmpty = stations.length === 0;

  return (
    <div className="d-flex flex-column vh-100 overflow-hidden">
      <Toolbar
        zoomLevel={zoomLevel}
        onZoomChange={handleZoomChange}
        onLoadWarnings={setLoadWarnings}
        onError={setErrorMessage}
        onAddJob={() => setJobModal({ mode: 'add' })}
        onOpenStations={() => setOpenPanel((p) => (p === 'stations' ? null : 'stations'))}
        onOpenProjects={() => setOpenPanel((p) => (p === 'projects' ? null : 'projects'))}
      />

      {isEmpty ? (
        <div className="flex-grow-1 d-flex flex-column align-items-center justify-content-center text-muted gap-3">
          <p className="fs-5 mb-0">No schedule loaded.</p>
          <p className="small mb-0">
            Use <strong>Load</strong> to open a schedule file, or generate sample data to explore
            the app.
          </p>
          <button className="btn btn-outline-secondary btn-sm" onClick={loadMockData}>
            Generate mock data
          </button>
        </div>
      ) : (
        <ErrorBoundary>
          <GanttView
            zoomLevel={zoomLevel}
            onEditJob={(job) => setJobModal({ mode: 'edit', job })}
          />
        </ErrorBoundary>
      )}

      {openPanel === 'stations' && (
        <StationPanel onClose={() => setOpenPanel(null)} />
      )}

      {openPanel === 'projects' && (
        <ProjectPanel onClose={() => setOpenPanel(null)} />
      )}

      {jobModal !== null && (
        <JobEditorModal
          {...jobModal}
          onClose={() => setJobModal(null)}
        />
      )}

      {loadWarnings.length > 0 && (
        <LoadWarningModal warnings={loadWarnings} onClose={() => setLoadWarnings([])} />
      )}

      {errorMessage !== null && (
        <ErrorModal message={errorMessage} onClose={() => setErrorMessage(null)} />
      )}
    </div>
  );
}
