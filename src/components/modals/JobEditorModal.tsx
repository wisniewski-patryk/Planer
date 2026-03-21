import { useState } from 'react';
import { format, parseISO, formatISO, startOfHour } from 'date-fns';
import { useScheduleStore } from '../../store';
import { SearchableSelect } from '../SearchableSelect/SearchableSelect';
import type { Job } from '../../types';

interface AddMode { mode: 'add' }
interface EditMode { mode: 'edit'; job: Job }
type Props = (AddMode | EditMode) & { onClose: () => void };

interface FormState {
  stationId: string;
  projectId: string;
  type: string;
  name: string;
  durationHours: string;
  startTime: string;
  cncProgramReady: boolean;
  materialReady: boolean;
}

export function JobEditorModal(props: Props) {
  const { mode, onClose } = props;

  const stations = useScheduleStore((s) => s.stations);
  const projects = useScheduleStore((s) => s.projects);
  const addJob = useScheduleStore((s) => s.addJob);
  const updateJob = useScheduleStore((s) => s.updateJob);

  const sortedStations = [...stations].sort((a, b) => a.order - b.order);

  const stationOptions = sortedStations.map((s) => ({ value: s.id, label: s.name }));
  const projectOptions = projects.map((p) => ({ value: p.id, label: p.name }));

  const [form, setForm] = useState<FormState>(() => {
    if (mode === 'edit') {
      const { job } = props;
      return {
        stationId: job.stationId,
        projectId: job.projectId,
        type: job.type,
        name: job.name,
        durationHours: String(job.durationHours),
        startTime: format(parseISO(job.startTime), "yyyy-MM-dd'T'HH:mm"),
        cncProgramReady: job.cncProgramReady,
        materialReady: job.materialReady,
      };
    }
    return {
      stationId: sortedStations[0]?.id ?? '',
      projectId: projects[0]?.id ?? '',
      type: '',
      name: '',
      durationHours: '1',
      startTime: '',
      cncProgramReady: false,
      materialReady: false,
    };
  });

  const [validationError, setValidationError] = useState<string | null>(null);

  function handleSubmit(e: { preventDefault(): void }) {
    e.preventDefault();
    setValidationError(null);

    const duration = parseInt(form.durationHours, 10);
    if (!form.name.trim()) { setValidationError('Name is required.'); return; }
    if (!form.projectId) { setValidationError('Project is required.'); return; }
    if (isNaN(duration) || duration < 1) { setValidationError('Duration must be at least 1 hour.'); return; }
    if (mode === 'add' && !form.stationId) { setValidationError('Station is required.'); return; }

    const parsedStartTime = form.startTime
      ? formatISO(startOfHour(parseISO(form.startTime)))
      : undefined;

    if (mode === 'add') {
      addJob({
        stationId: form.stationId,
        projectId: form.projectId,
        type: form.type.trim(),
        name: form.name.trim(),
        durationHours: duration,
        startTime: parsedStartTime,
        cncProgramReady: form.cncProgramReady,
        materialReady: form.materialReady,
      });
    } else {
      updateJob(props.job.id, {
        projectId: form.projectId,
        type: form.type.trim(),
        name: form.name.trim(),
        durationHours: duration,
        ...(parsedStartTime !== undefined ? { startTime: parsedStartTime } : {}),
        cncProgramReady: form.cncProgramReady,
        materialReady: form.materialReady,
      });
    }

    onClose();
  }

  return (
    <>
      <div
        className="modal show d-block"
        tabIndex={-1}
        role="dialog"
        style={{ zIndex: 1055 }}
        onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      >
        <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">{mode === 'add' ? 'Add Job' : 'Edit Job'}</h5>
              <button type="button" className="btn-close" onClick={onClose} />
            </div>

            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {validationError && (
                  <div className="alert alert-danger py-2 mb-3">{validationError}</div>
                )}

                {mode === 'add' && (
                  <div className="mb-3">
                    <label className="form-label fw-semibold" htmlFor="jobEditor_station">
                      Station
                    </label>
                    {stationOptions.length === 0 ? (
                      <p className="text-muted small mb-0">No stations available.</p>
                    ) : (
                      <SearchableSelect
                        id="jobEditor_station"
                        options={stationOptions}
                        value={form.stationId}
                        onChange={(v) => setForm((f) => ({ ...f, stationId: v }))}
                      />
                    )}
                  </div>
                )}

                <div className="mb-3">
                  <label className="form-label fw-semibold" htmlFor="jobEditor_project">
                    Project
                  </label>
                  {projectOptions.length === 0 ? (
                    <p className="text-muted small mb-0">No projects available.</p>
                  ) : (
                    <SearchableSelect
                      id="jobEditor_project"
                      options={projectOptions}
                      value={form.projectId}
                      onChange={(v) => setForm((f) => ({ ...f, projectId: v }))}
                    />
                  )}
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold">Type</label>
                  <input
                    type="text"
                    className="form-control"
                    maxLength={80}
                    placeholder="e.g. Milling, Turning"
                    value={form.type}
                    onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold">
                    Name <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    maxLength={120}
                    placeholder="Job name"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    autoFocus
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold">
                    Duration (hours) <span className="text-danger">*</span>
                  </label>
                  <input
                    type="number"
                    className="form-control"
                    min={1}
                    step={1}
                    value={form.durationHours}
                    onChange={(e) => setForm((f) => ({ ...f, durationHours: e.target.value }))}
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold">
                    Start Time{' '}
                    <span className="text-muted fw-normal">
                      {mode === 'add' ? '(optional — leave blank to append after last job)' : '(optional — leave blank to keep current)'}
                    </span>
                  </label>
                  <input
                    type="datetime-local"
                    className="form-control"
                    step={3600}
                    value={form.startTime}
                    onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))}
                  />
                  <div className="form-text">Times snap to whole hours. If the chosen time conflicts with the previous job it is clamped automatically.</div>
                </div>

                <div className="d-flex gap-4">
                  <div className="form-check">
                    <input
                      type="checkbox"
                      className="form-check-input"
                      id="jobEditor_cncReady"
                      checked={form.cncProgramReady}
                      onChange={(e) => setForm((f) => ({ ...f, cncProgramReady: e.target.checked }))}
                    />
                    <label className="form-check-label" htmlFor="jobEditor_cncReady">
                      CNC program ready
                    </label>
                  </div>
                  <div className="form-check">
                    <input
                      type="checkbox"
                      className="form-check-input"
                      id="jobEditor_materialReady"
                      checked={form.materialReady}
                      onChange={(e) => setForm((f) => ({ ...f, materialReady: e.target.checked }))}
                    />
                    <label className="form-check-label" htmlFor="jobEditor_materialReady">
                      Material ready
                    </label>
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={onClose}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {mode === 'add' ? 'Add Job' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
      <div className="modal-backdrop fade show" style={{ zIndex: 1050 }} />
    </>
  );
}
