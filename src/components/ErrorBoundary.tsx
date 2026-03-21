import { Component, type ReactNode, type ErrorInfo } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[ErrorBoundary] Render error:', error, info.componentStack);
  }

  render() {
    const { error } = this.state;
    if (error) {
      return (
        <div className="flex-grow-1 d-flex flex-column align-items-center justify-content-center gap-3 p-4">
          <div className="alert alert-danger" role="alert" style={{ maxWidth: 520 }}>
            <h5 className="alert-heading mb-2">Unexpected Rendering Error</h5>
            <p className="mb-2 small text-break">{error.message}</p>
            <hr />
            <p className="mb-0 small">
              Your schedule data is safe. Click <strong>Reset view</strong> to reload the
              Gantt grid without losing any data.
            </p>
          </div>
          <button
            className="btn btn-outline-danger btn-sm"
            onClick={() => this.setState({ error: null })}
          >
            Reset view
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
