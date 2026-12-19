import React from 'react';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(): void {
    // Intentionally suppress technical stack traces from end users.
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen bg-[#F8F0E9] text-[#633C38] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#FFFDFC] border border-[#E8C5BE] rounded-3xl p-8 text-center shadow-md">
            <div className="w-12 h-12 rounded-2xl bg-[#E8C5BE]/60 text-[#C97870] flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-extrabold text-[#633C38] mb-2">
              Something went wrong
            </h1>
            <p className="text-sm text-[#8C5752] leading-relaxed mb-6">
              We could not display this section right now. Please refresh the page or return to the home screen.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#C97870] hover:bg-[#b5655d] text-[#FFFDFC] text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Refresh Page</span>
              </button>
              <a
                href="/"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#F8F0E9] hover:bg-[#E8C5BE]/50 text-[#633C38] border border-[#E8C5BE] text-xs font-bold uppercase tracking-wider transition-colors"
              >
                <Home className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Back Home</span>
              </a>
            </div>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
