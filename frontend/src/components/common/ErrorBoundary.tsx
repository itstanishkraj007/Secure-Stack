import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected portal rendering error.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Secure Stack UI boundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8FAF9] px-6 py-16 flex items-center justify-center">
          <div className="card max-w-lg w-full p-8 space-y-4 text-center border-slate-300">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-800 border border-rose-200">
              <AlertTriangle size={24} aria-hidden="true" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Portal View Recovery Required</h1>
            <p className="text-sm text-slate-700 leading-relaxed">
              An unexpected error interrupted this AICTE SDMS module. Your institutional submissions and
              cryptographic ledger remain unaffected.
            </p>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-700 text-left break-words">
              {this.state.message}
            </div>
            <div className="flex justify-center gap-3 pt-2">
              <button type="button" onClick={() => window.location.assign('/')} className="btn-secondary">
                Return to Portal Home
              </button>
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="btn-primary"
              >
                <RotateCcw size={15} aria-hidden="true" />
                <span>Reload Workspace</span>
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
