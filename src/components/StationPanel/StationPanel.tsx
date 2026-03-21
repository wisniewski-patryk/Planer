import { useState, useEffect } from 'react';
import { useScheduleStore } from '../../store';
import type { Station } from '../../types';

interface Props {
  onClose: () => void;
}

export function StationPanel({ onClose }: Props) {
  const stations = useScheduleStore((s) => s.stations);
  const jobs = useScheduleStore((s) => s.jobs);
  const addStation = useScheduleStore((s) => s.addStation);
  const renameStation = useScheduleStore((s) => s.renameStation);
  const removeStation = useScheduleStore((s) => s.removeStation);
  const reorderStation = useScheduleStore((s) => s.reorderStation);

  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const sorted = [...stations].sort((a, b) => a.order - b.order);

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
    addStation(trimmed);
    setNewName('');
  }

  function startRename(station: Station) {
    setEditingId(station.id);
    setEditingName(station.name);
  }

  function commitRename() {
    const trimmed = editingName.trim();
    if (editingId && trimmed) renameStation(editingId, trimmed);
    setEditingId(null);
    setEditingName('');
  }

  function cancelRename() {
    setEditingId(null);
    setEditingName('');
  }

  function handleDelete(station: Station) {
    const jobCount = jobs.filter((j) => j.stationId === station.id).length;
    const message =
      jobCount > 0
        ? `Station "${station.name}" has ${jobCount} job(s). Delete the station and all its jobs?`
        : `Delete station "${station.name}"?`;
    if (window.confirm(message)) removeStation(station.id);
  }

  function moveUp(station: Station, idx: number) {
    if (idx === 0) return;
    reorderStation(station.id, sorted[idx - 1].order);
  }

  function moveDown(station: Station, idx: number) {
    if (idx === sorted.length - 1) return;
    reorderStation(station.id, sorted[idx + 1].order);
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
          width: 360,
          zIndex: 1045,
          backgroundColor: '#fff',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '-4px 0 16px rgba(0,0,0,0.15)',
        }}
      >
        <div className="d-flex align-items-center px-3 py-2 border-bottom bg-light flex-shrink-0">
          <h6 className="mb-0 fw-semibold flex-grow-1">Manage Stations</h6>
          <button className="btn-close" onClick={onClose} aria-label="Close" />
        </div>

        <div className="p-3 border-bottom flex-shrink-0">
          <div className="d-flex gap-2">
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="New station name"
              maxLength={80}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAdd();
              }}
            />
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
          {sorted.length === 0 && (
            <p className="text-muted small p-3 mb-0">No stations yet.</p>
          )}

          {sorted.map((station, idx) => {
            const jobCount = jobs.filter((j) => j.stationId === station.id).length;
            const isEditing = editingId === station.id;

            return (
              <div
                key={station.id}
                className="d-flex align-items-center gap-2 px-3 py-2 border-bottom"
              >
                <div className="d-flex flex-column flex-shrink-0" style={{ gap: 2 }}>
                  <button
                    className="btn btn-outline-secondary p-0"
                    style={{ fontSize: 9, lineHeight: 1, width: 20, height: 15 }}
                    onClick={() => moveUp(station, idx)}
                    disabled={idx === 0}
                    title="Move up"
                  >
                    ▲
                  </button>
                  <button
                    className="btn btn-outline-secondary p-0"
                    style={{ fontSize: 9, lineHeight: 1, width: 20, height: 15 }}
                    onClick={() => moveDown(station, idx)}
                    disabled={idx === sorted.length - 1}
                    title="Move down"
                  >
                    ▼
                  </button>
                </div>

                {isEditing ? (
                  <input
                    type="text"
                    className="form-control form-control-sm flex-grow-1"
                    maxLength={80}
                    value={editingName}
                    autoFocus
                    onChange={(e) => setEditingName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitRename();
                      if (e.key === 'Escape') cancelRename();
                    }}
                    onBlur={commitRename}
                  />
                ) : (
                  <span className="flex-grow-1 text-truncate" style={{ fontSize: 13 }}>
                    {station.name}
                    {jobCount > 0 && (
                      <span className="ms-1 text-muted" style={{ fontSize: 11 }}>
                        ({jobCount})
                      </span>
                    )}
                  </span>
                )}

                {isEditing ? (
                  <button
                    className="btn btn-sm btn-outline-secondary flex-shrink-0"
                    style={{ fontSize: 11, padding: '2px 8px' }}
                    onClick={cancelRename}
                  >
                    Cancel
                  </button>
                ) : (
                  <>
                    <button
                      className="btn btn-sm btn-outline-secondary flex-shrink-0"
                      style={{ fontSize: 11, padding: '2px 7px' }}
                      onClick={() => startRename(station)}
                      title="Rename"
                    >
                      ✎
                    </button>
                    <button
                      className="btn btn-sm btn-outline-danger flex-shrink-0"
                      style={{ fontSize: 11, padding: '2px 7px' }}
                      onClick={() => handleDelete(station)}
                      title="Delete"
                    >
                      ×
                    </button>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
