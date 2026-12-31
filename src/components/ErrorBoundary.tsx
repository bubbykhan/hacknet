import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('App ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-[#070A0A] flex items-center justify-center p-4">
          <div className="max-w-[366px] w-full bg-dark-surface-container-lowest border border-dark-error/60 rounded-[10px] p-gutter-lg flex flex-col gap-gutter-sm">
            <h1 className="font-headline text-headline-md text-dark-on-surface">
              Runtime Error
            </h1>
            <p className="font-mono text-mono-sm text-dark-on-surface-variant break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="w-full px-gutter-md py-gutter-sm bg-dark-primary text-dark-on-primary rounded font-label text-label-lg cursor-pointer"
            >
              Retry
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
