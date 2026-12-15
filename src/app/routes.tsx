import { lazy } from 'react';
import { createBrowserRouter, Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from './hooks/useAuth';

const HomePage = lazy(() => import('./pages/HomePage').then((module) => ({ default: module.HomePage })));
const LoginPage = lazy(() => import('./pages/LoginPage').then((module) => ({ default: module.LoginPage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((module) => ({ default: module.DashboardPage })));
const OverviewTab = lazy(() => import('./components/dashboard/OverviewTab').then((module) => ({ default: module.OverviewTab })));
const HistoryTab = lazy(() => import('./components/dashboard/HistoryTab').then((module) => ({ default: module.HistoryTab })));
const UploadTab = lazy(() => import('./components/dashboard/UploadTab').then((module) => ({ default: module.UploadTab })));
const ReportsTab = lazy(() => import('./components/dashboard/ReportsTab').then((module) => ({ default: module.ReportsTab })));
const ScanDeepLinkPage = lazy(() => import('./pages/ScanDeepLinkPage').then((module) => ({ default: module.ScanDeepLinkPage })));
const GlossaryPage = lazy(() => import('./pages/GlossaryPage').then((module) => ({ default: module.GlossaryPage })));
const ReportVerifyPage = lazy(() => import('./pages/ReportVerifyPage').then((module) => ({ default: module.ReportVerifyPage })));
const TrustDocsPage = lazy(() => import('./pages/TrustDocsPage').then((module) => ({ default: module.TrustDocsPage })));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then((module) => ({ default: module.NotFoundPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((module) => ({ default: module.SettingsPage })));
const InviteAcceptPage = lazy(() => import('./pages/InviteAcceptPage').then((module) => ({ default: module.InviteAcceptPage })));
const DevKitPage = lazy(() => import('./pages/DesignKitPage').then((module) => ({ default: module.DesignKitPage })));

const developmentRoutes = import.meta.env.DEV ? [{ path: '/dev/kit', Component: DevKitPage }] : [];

/**
 * Protected layout — redirects to /login if no authenticated user found in localStorage.
 */
function ProtectedLayout() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();
  if (loading) {
    return <main className="qa-page qa-liquid-page"><div className="qa-skeleton" style={{ width: 220, height: 18 }} /><p className="qa-page-subtitle">Checking workspace session…</p></main>;
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }
  return <Outlet />;
}

export const router = createBrowserRouter([
  ...developmentRoutes,
  {
    path: '/',
    Component: HomePage,
  },
  {
    path: '/login',
    Component: LoginPage,
  },
  {
    path: '/invite/:token',
    Component: InviteAcceptPage,
  },
  { path: '/glossary', Component: GlossaryPage },
  { path: '/verify', Component: ReportVerifyPage },
  { path: '/methodology', Component: TrustDocsPage },
  { path: '/security', Component: TrustDocsPage },
  { path: '/limitations', Component: TrustDocsPage },
  {
    // Wrapper that enforces authentication
    element: <ProtectedLayout />,
    children: [
      {
        path: '/dashboard',
        Component: DashboardPage,
        children: [
          { index: true, Component: OverviewTab },
          { path: 'history', Component: HistoryTab },
          { path: 'upload', Component: UploadTab },
          { path: 'reports', Component: ReportsTab },
          { path: 'settings', Component: SettingsPage },
          { path: 'scans/:id/:tab?', Component: ScanDeepLinkPage },
        ],
      },
      // Shareable scan URLs remain stable even when the viewer is outside the dashboard shell.
      { path: '/scans/:id/:tab?', Component: ScanDeepLinkPage },
    ],
  },
  {
    path: '*',
    Component: NotFoundPage,
  },
]);
