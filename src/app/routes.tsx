import { lazy } from 'react';
import { createBrowserRouter, Navigate, Outlet } from 'react-router';
import { useAuth } from './hooks/useAuth';

const HomePage = lazy(() => import('./pages/HomePage').then((module) => ({ default: module.HomePage })));
const LoginPage = lazy(() => import('./pages/LoginPage').then((module) => ({ default: module.LoginPage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((module) => ({ default: module.DashboardPage })));
const OverviewTab = lazy(() => import('./components/dashboard/OverviewTab').then((module) => ({ default: module.OverviewTab })));
const HistoryTab = lazy(() => import('./components/dashboard/HistoryTab').then((module) => ({ default: module.HistoryTab })));
const UploadTab = lazy(() => import('./components/dashboard/UploadTab').then((module) => ({ default: module.UploadTab })));
const ReportsTab = lazy(() => import('./components/dashboard/ReportsTab').then((module) => ({ default: module.ReportsTab })));

/**
 * Protected layout — redirects to /login if no authenticated user found in localStorage.
 */
function ProtectedLayout() {
  const { isAuthenticated, loading } = useAuth();
  if (loading) {
    return <div style={{ padding: 32 }}>Checking session…</div>;
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <Outlet />;
}

export const router = createBrowserRouter([
  {
    path: '/',
    Component: HomePage,
  },
  {
    path: '/login',
    Component: LoginPage,
  },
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
        ],
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);
