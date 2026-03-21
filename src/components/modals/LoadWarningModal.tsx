import type { LoadWarning } from '../../types';

interface Props {
  warnings: LoadWarning[];
  onClose: () => void;
}

export function LoadWarningModal({ warnings, onClose }: Props) {
  if (warnings.length === 0) return null;

  return (
    <div
      className="modal d-block"
      tabIndex={-1}
      role="dialog"
      style={{ backgroundColor: 'rgba(0,0,0,0.4)' }}
    >
      <div className="modal-dialog modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header bg-warning-subtle">
            <h5 className="modal-title">⚠ Load Warnings</h5>
            <button type="button" className="btn-close" onClick={onClose} />
          </div>
          <div className="modal-body">
            <p className="text-muted small mb-2">
              The schedule was loaded, but the following issues were found and automatically
              corrected:
            </p>
            <ul className="list-group list-group-flush">
              {warnings.map((w, i) => (
                <li key={i} className="list-group-item list-group-item-warning small py-1">
                  {w.message}
                </li>
              ))}
            </ul>
          </div>
          <div className="modal-footer">
            <button className="btn btn-secondary btn-sm" onClick={onClose}>
              Dismiss
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
