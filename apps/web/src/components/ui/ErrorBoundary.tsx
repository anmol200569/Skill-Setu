import React from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import i18n from '../../i18n';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected rendering error'
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('Uncaught application error:', error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const t = i18n.t.bind(i18n);

    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
        <div
          role="alert"
          className="max-w-md w-full rounded-2xl border border-border bg-card p-8 shadow-lg text-center space-y-4"
        >
          <div className="w-12 h-12 rounded-full bg-[#C2410C]/10 text-[#C2410C] dark:text-orange-400 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-serif font-bold text-foreground">
            {t('errorBoundary.title', 'Something went wrong')}
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {t(
              'errorBoundary.description',
              'We hit an unexpected issue while displaying this view. Your progress is safe—try reloading or returning home.'
            )}
          </p>
          <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#C2410C] px-4 py-2 text-sm font-medium text-white hover:bg-[#9A3412] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C] focus-visible:ring-offset-2"
            >
              <RefreshCw className="w-4 h-4" />
              <span>{t('errorBoundary.reload', 'Reload Page')}</span>
            </button>
            <a
              href="/"
              onClick={this.handleRetry}
              className="inline-flex items-center justify-center gap-1.5 rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C] focus-visible:ring-offset-2"
            >
              <Home className="w-4 h-4" />
              <span>{t('errorBoundary.home', 'Back to Home')}</span>
            </a>
          </div>
        </div>
      </div>
    );
  }
}
