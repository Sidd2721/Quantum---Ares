import { Suspense } from 'react';
import { RouterProvider } from 'react-router';
import { Toaster } from 'sonner';
import { router } from './routes';
import { ThemeProvider } from './hooks/useTheme';
import { GraphProvider } from './hooks/useGraphContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { NetworkStatus } from './components/NetworkStatus';
import { SignalCursor } from './components/home/SignalCursor';

export default function App() {
  return (
    <ThemeProvider>
      <GraphProvider>
        <ErrorBoundary>
          <NetworkStatus />
          <SignalCursor />
          <Suspense fallback={<div aria-live="polite" style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: 'var(--c-primary)' }}><div><div className="qa-skeleton" style={{ width: 220, height: 18, margin: '0 auto 12px' }} /><span>Loading QUANTUM-ARES…</span></div></div>}>
            <RouterProvider router={router} />
          </Suspense>
        </ErrorBoundary>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: 'var(--c-bg-card)',
              border: '1px solid var(--c-border-accent)',
              color: 'var(--c-text-main)',
              fontFamily: "var(--qa-font-body)",
            },
          }}
        />
      </GraphProvider>
    </ThemeProvider>
  );
}
