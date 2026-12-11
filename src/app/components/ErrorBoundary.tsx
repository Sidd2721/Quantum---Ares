import React from 'react';

interface ErrorBoundaryState { hasError: boolean; message: string; }

export class ErrorBoundary extends React.Component<React.PropsWithChildren, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'An unexpected interface error occurred.' };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('QUANTUM-ARES UI error', error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <main role="alert" style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, background: 'var(--c-bg-alt)', color: 'var(--c-primary)', fontFamily: "'DM Sans', sans-serif" }}>
        <section style={{ maxWidth: 520, padding: 32, background: 'var(--c-bg-card)', border: '1px solid var(--c-border)', borderRadius: 16, boxShadow: '0 8px 30px var(--c-shadow)' }}>
          <h1 style={{ marginTop: 0 }}>The dashboard needs a refresh</h1>
          <p style={{ color: 'var(--c-text-sub)' }}>{this.state.message}</p>
          <button type="button" onClick={() => window.location.reload()} style={{ minHeight: 44, padding: '10px 18px', border: 0, borderRadius: 8, background: 'var(--c-primary)', color: 'var(--c-text-inverse)', cursor: 'pointer' }}>Reload dashboard</button>
        </section>
      </main>
    );
  }
}
