import React from 'react';
import { ChunkyButton } from './ChunkyButton';

export interface ErrorBoundaryProps {
  children: React.ReactNode;
  onReset?: () => void;
  resetKey?: string | number;
  title?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || String(error || 'Erreur inconnue'),
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[ErrorBoundary] Caught render error:', error, info.componentStack);
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, errorMessage: '' });
    }
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
    this.props.onReset?.();
  };

  private handleReload = (): void => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const heading = this.props.title ?? 'Oups, un incident est survenu';

    return (
      <div
        role="alert"
        data-testid="error-boundary-fallback"
        className="min-h-[100dvh] w-full max-w-[430px] mx-auto flex flex-col items-center justify-center px-6 py-10 text-center space-y-5 bg-white text-[#3C3C3C] dark:bg-[#131F24] dark:text-[#F1F5F9]"
      >
        {/* Minimal inline SVG alert mascot so fallback cannot throw */}
        <svg
          width="88"
          height="88"
          viewBox="0 0 88 88"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <circle cx="44" cy="44" r="40" fill="#FFF3D6" stroke="#FF9600" strokeWidth="4" />
          <path
            d="M44 22L64 58H24L44 22Z"
            fill="#FF9600"
            stroke="#E07B00"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <rect x="41.5" y="34" width="5" height="13" rx="2.5" fill="#FFFFFF" />
          <circle cx="44" cy="52" r="2.8" fill="#FFFFFF" />
        </svg>

        <div className="space-y-2 max-w-sm">
          <h1 className="text-xl font-black text-[#3C3C3C] dark:text-[#F1F5F9]">
            {heading}
          </h1>
          <p className="text-sm font-bold text-[#777777] dark:text-slate-300">
            Pas d&apos;inquiétude, ta progression est sauvegardée localement.
          </p>
        </div>

        <div className="w-full max-w-sm rounded-2xl border-2 border-[#E5E5E5] bg-[#F7F7F7] px-3.5 py-2.5 text-left dark:border-[#2B3E47] dark:bg-[#1B2B32]">
          <div className="text-[10px] font-black uppercase tracking-wider text-[#777777] dark:text-slate-400 mb-1">
            Détail technique
          </div>
          <p className="font-mono text-[11px] font-semibold text-[#C82323] dark:text-[#FF9E9E] break-words">
            {this.state.errorMessage}
          </p>
        </div>

        <div className="w-full max-w-sm space-y-2.5 pt-1">
          <ChunkyButton
            variant="green"
            fullWidth
            size="md"
            data-testid="error-boundary-back"
            onClick={this.handleReset}
          >
            Retour au parcours
          </ChunkyButton>
          <ChunkyButton
            variant="blue"
            fullWidth
            size="md"
            data-testid="error-boundary-reload"
            onClick={this.handleReload}
          >
            Recharger l&apos;application
          </ChunkyButton>
        </div>
      </div>
    );
  }
}
