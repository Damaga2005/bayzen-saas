import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { translate, type Lang, type UiKey } from '../i18n';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
  resetKey?: string;
  lang?: Lang;
}

interface ErrorBoundaryState {
  error: Error | null;
  resetKey?: string;
}

/** Catches render crashes in a view so the whole app shell survives. */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null, resetKey: this.props.resetKey };

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { error };
  }

  static getDerivedStateFromProps(props: ErrorBoundaryProps, state: ErrorBoundaryState): Partial<ErrorBoundaryState> | null {
    if (props.resetKey !== state.resetKey) {
      return { error: null, resetKey: props.resetKey };
    }
    return null;
  }

  componentDidCatch(error: Error) {
    console.error('[Bayzen] ErrorBoundary:', error);
  }

  private handleRetry = () => {
    this.setState({ error: null });
  };

  render() {
    if (this.state.error) {
      return (
        <div className="bento-tile p-6 flex flex-col items-center gap-3 text-center" role="alert">
          <AlertTriangle className="w-8 h-8 text-amber-500" aria-hidden="true" />
          <div className="text-sm font-bold text-[var(--ink-primary)]">
            {this.props.fallbackTitle ?? translate(this.props.lang ?? 'es', 'err.title')}
          </div>
          <p className="text-xs text-[var(--ink-muted)] max-w-sm">
            {translate(this.props.lang ?? 'es', 'err.body')}
          </p>
          <button
            type="button"
            onClick={this.handleRetry}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#C84B24] hover:bg-[#B13E1B] text-white text-xs font-semibold transition-colors active:scale-[0.98]"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            {translate(this.props.lang ?? 'es', 'err.retry')}
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
