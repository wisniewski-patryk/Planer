import { useState, useEffect } from 'react';
import { useScheduleStore } from '../../store';
import type { Project } from '../../types';

interface Props {
  onClose: () => void;
}

interface EditState {
  name: string;
  color: string;
}

export function ProjectPanel({ onClose }: Props) {
  const projects = useScheduleStore((s) => s.projects);
  const jobs = useScheduleStore((s) => s.jobs);
  const addProject = useScheduleStore((s) => s.addProject);
  const updateProject = useScheduleStore((s) => s.updateProject);
  const removeProject = useScheduleStore((s) => s.removeProject);

  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState('#3b82f6');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editState, setEditState] = useState<EditState>({ name: '', color: '' });

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  function handleAdd() {
    const trimmed = newName.trim();
    if (!trimmed) return;
    addProject(trimmed, newColor);
    setNewName('');
    setNewColor('#3b82f6');
  }

  function startEdit(project: Project) {
    setEditingId(project.id);
    setEditState({ name: project.name, color: project.color });
  }

  function commitEdit() {
    if (!editingId) return;
    const trimmed = editState.name.trim();
    if (trimmed) updateProject(editingId, { name: trimmed, color: editState.color });
    setEditingId(null);
  }

  function cancelEdit() {
    setEditingId(null);
  }

  function handleDelete(project: Project) {
    const jobCount = jobs.filter((j) => j.projectId === project.id).length;
    if (jobCount > 0) return;
    if (window.confirm(`Delete project "${project.name}"?`)) {
      removeProject(project.id);
    }
  }

  return (
    <>
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 1040,
          backgroundColor: 'rgba(0,0,0,0.4)',
        }}
        onClick={onClose}
      />

      <div
        style={{
          position: 'fixed',
          top: 0,
          right: 0,
          bottom: 0,
          width: 380,
          zIndex: 1045,
          backgroundColor: '#fff',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '-4px 0 16px rgba(0,0,0,0.15)',
        }}
      >
        <div className="d-flex align-items-center px-3 py-2 border-bottom bg-light flex-shrink-0">
          <h6 className="mb-0 fw-semibold flex-grow-1">Manage Projects</h6>
          <button className="btn-close" onClick={onClose} aria-label="Close" />
        </div>

        <div className="p-3 border-bottom flex-shrink-0">
          <div className="d-flex gap-2 align-items-end">
            <div className="flex-grow-1">
              <label className="form-label form-label-sm mb-1" style={{ fontSize: 12 }}>
                Name
              </label>
              <input
                type="text"
                className="form-control form-control-sm"
                placeholder="New project name"
                maxLength={80}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAdd();
                }}
              />
            </div>
            <div>
              <label className="form-label form-label-sm mb-1" style={{ fontSize: 12 }}>
                Color
              </label>
              <input
                type="color"
                className="form-control form-control-color form-control-sm"
                value={newColor}
                onChange={(e) => setNewColor(e.target.value)}
                title="Project color"
                style={{ width: 38, padding: '2px 3px' }}
              />
            </div>
            <button
              className="btn btn-sm btn-primary flex-shrink-0"
              onClick={handleAdd}
              disabled={!newName.trim()}
            >
              Add
            </button>
          </div>
        </div>

        <div className="overflow-auto flex-grow-1">
          {projects.length === 0 && (
            <p className="text-muted small p-3 mb-0">No projects yet.</p>
          )}

          {projects.map((project) => {
            const jobCount = jobs.filter((j) => j.projectId === project.id).length;
            const isEditing = editingId === project.id;

            return (
              <div key={project.id} className="border-bottom">
                <div className="d-flex align-items-center gap-2 px-3 py-2">
                  <div
                    style={{
                      width: 16,
                      height: 16,
                      borderRadius: 3,
                      flexShrink: 0,
                      backgroundColor: project.color,
                      border: '1px solid rgba(0,0,0,0.15)',
                    }}
                  />
                  <span className="flex-grow-1 text-truncate" style={{ fontSize: 13 }}>
                    {project.name}
                    {jobCount > 0 && (
                      <span className="ms-1 text-muted" style={{ fontSize: 11 }}>
                        ({jobCount} job{jobCount !== 1 ? 's' : ''})
                      </span>
                    )}
                  </span>

                  {isEditing ? (
                    <div className="d-flex gap-1 flex-shrink-0">
                      <button
                        className="btn btn-sm btn-primary"
                        style={{ fontSize: 11, padding: '2px 8px' }}
                        onClick={commitEdit}
                      >
                        Save
                      </button>
                      <button
                        className="btn btn-sm btn-outline-secondary"
                        style={{ fontSize: 11, padding: '2px 8px' }}
                        onClick={cancelEdit}
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        className="btn btn-sm btn-outline-secondary flex-shrink-0"
                        style={{ fontSize: 11, padding: '2px 7px' }}
                        onClick={() => startEdit(project)}
                        title="Edit"
                      >
                        ✎
                      </button>
                      <button
                        className="btn btn-sm btn-outline-danger flex-shrink-0"
                        style={{ fontSize: 11, padding: '2px 7px' }}
                        onClick={() => handleDelete(project)}
                        disabled={jobCount > 0}
                        title={
                          jobCount > 0
                            ? `${jobCount} job(s) use this project — reassign them first`
                            : 'Delete'
                        }
                      >
                        ×
                      </button>
                    </>
                  )}
                </div>

                {isEditing && (
                  <div className="px-3 pb-3 d-flex gap-2 align-items-end">
                    <div className="flex-grow-1">
                      <label className="form-label form-label-sm mb-1" style={{ fontSize: 12 }}>
                        Name
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        maxLength={80}
                        autoFocus
                        value={editState.name}
                        onChange={(e) =>
                          setEditState((s) => ({ ...s, name: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitEdit();
                          if (e.key === 'Escape') cancelEdit();
                        }}
                      />
                    </div>
                    <div>
                      <label className="form-label form-label-sm mb-1" style={{ fontSize: 12 }}>
                        Color
                      </label>
                      <input
                        type="color"
                        className="form-control form-control-color form-control-sm"
                        value={editState.color}
                        onChange={(e) =>
                          setEditState((s) => ({ ...s, color: e.target.value }))
                        }
                        style={{ width: 38, padding: '2px 3px' }}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
