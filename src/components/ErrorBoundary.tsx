import React from 'react';
import {AlertTriangle, RotateCcw} from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  {children: React.ReactNode},
  ErrorBoundaryState
> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = {hasError: false, message: ''};
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('App ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full bg-[#111315] text-[#F3EFE6] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#181B1E] border border-red-500/40 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-red-400">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h2 className="font-display text-2xl font-bold">
                System Recovery
              </h2>
            </div>
            <p className="text-xs text-[#D6CFC2] leading-relaxed">
              Something interrupted the game or cloud sync service. Your local progress is safely stored on this device.
            </p>
            <p className="text-[11px] font-mono-tabular text-red-300 bg-black/30 rounded-lg p-2.5 break-words max-h-28 overflow-auto">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[42px] w-full rounded-xl bg-amber-500 hover:bg-amber-400 text-[#111315] font-bold text-xs flex items-center justify-center gap-2 transition"
            >
              <RotateCcw className="w-4 h-4" />
              Reload Game
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
