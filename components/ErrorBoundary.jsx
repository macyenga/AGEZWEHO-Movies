import React from 'react';
import Link from 'next/link';
import { AlertTriangle, RotateCcw, Home } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    if (process.env.NODE_ENV !== 'production') {
      console.error('[ErrorBoundary]', error);
    }
  }

  handleReset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[70vh] flex items-center justify-center px-6 py-16 bg-deep">
          <div
            className="max-w-md w-full rounded-2xl p-6 sm:p-8 text-center space-y-4"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border2)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div
              className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center"
              style={{
                background: 'var(--warn-bg)',
                border: '1px solid var(--warn-border)',
                color: 'var(--warn)',
              }}
            >
              <AlertTriangle size={26} />
            </div>
            <h2
              className="font-cinzel text-xl font-bold"
              style={{ fontFamily: 'Cinzel, serif', color: 'var(--text)' }}
            >
              Something went wrong
            </h2>
            <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
              An unexpected display error occurred on this page. You can retry loading it or return home.
            </p>
            <div className="flex items-center justify-center gap-3 pt-2 flex-wrap">
              <button
                type="button"
                onClick={this.handleReset}
                className="btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
              >
                <RotateCcw size={13} />
                Try Again
              </button>
              <Link
                href="/"
                onClick={this.handleReset}
                className="btn-ghost inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold"
              >
                <Home size={13} />
                Back Home
              </Link>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
