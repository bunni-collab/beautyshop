import { Component, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface BoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, BoundaryState> {
  state: BoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application render error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F7EFE6] px-6 text-center text-[#2A0E12]">
          <div className="max-w-md border border-[#E2D3C4] bg-[#FFFBF7] p-8 shadow-sm space-y-4">
            <h1 className="font-serif text-2xl">Something went wrong</h1>
            <p className="text-sm text-[#6C4D52]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="bg-[#4A0F16] px-6 py-2.5 text-xs font-medium uppercase tracking-[0.12em] text-[#F7EFE6] cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  );
}
