import React from 'react';
import { Button } from './ui/Primitives';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--color-background)]">
          <div className="max-w-md w-full p-6 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-[var(--radius-large)] text-center">
            <h1 className="text-xl font-bold text-[var(--color-text-primary)]">Something went wrong</h1>
            <p className="text-sm text-[var(--color-text-secondary)] mt-2 break-words">
              {this.state.message}
            </p>
            <div className="mt-5 flex justify-center">
              <Button onClick={() => window.location.reload()}>Reload Application</Button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
