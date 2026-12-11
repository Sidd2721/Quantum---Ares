import { Suspense } from 'react';
import { RouterProvider } from 'react-router';
import { Toaster } from 'sonner';
import { router } from './routes';
import { ThemeProvider } from './hooks/useTheme';
import { GraphProvider } from './hooks/useGraphContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { NetworkStatus } from './components/NetworkStatus';

export default function App() {
  return (
    <ThemeProvider>
      <GraphProvider>
        <ErrorBoundary>
          <NetworkStatus />
          <Suspense fallback={<div role="status" style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: 'var(--c-primary)' }}>Loading QUANTUM-ARES…</div>}>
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
              fontFamily: "'DM Sans', sans-serif",
            },
          }}
        />
      </GraphProvider>
    </ThemeProvider>
  );
}
