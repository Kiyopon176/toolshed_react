import { lazy } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { ProtectedRoute, GuestOnlyRoute } from './routes/RouteGuards';
import HomePage from './pages/HomePage';
import NotFoundPage from './pages/NotFoundPage';
import { RouteError } from './pages/RouteError';

// Code-split pages (React.lazy + Suspense in AppLayout).
const AboutPage = lazy(() => import('./pages/AboutPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const SignupPage = lazy(() => import('./pages/SignupPage'));
const ToolsPage = lazy(() => import('./pages/ToolsPage'));
const ToolDetailsPage = lazy(() => import('./pages/ToolDetailsPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage'));
const ProjectDetailsPage = lazy(() => import('./pages/ProjectDetailsPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const MyToolsPage = lazy(() => import('./pages/MyToolsPage'));
const OfflinePage = lazy(() => import('./pages/OfflinePage'));

const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'about', element: <AboutPage /> },
      { path: 'offline', element: <OfflinePage /> },
      {
        path: 'tools',
        children: [
          { index: true, element: <ToolsPage /> },
          { path: ':toolId', element: <ToolDetailsPage /> },
        ],
      },
      {
        element: <GuestOnlyRoute />,
        children: [
          { path: 'login', element: <LoginPage /> },
          { path: 'signup', element: <SignupPage /> },
        ],
      },
      {
        // Everything below requires authentication.
        element: <ProtectedRoute />,
        children: [
          { path: 'dashboard', element: <DashboardPage /> },
          {
            path: 'projects',
            children: [
              { index: true, element: <ProjectsPage /> },
              { path: ':projectId', element: <ProjectDetailsPage /> },
            ],
          },
          { path: 'my-tools', element: <MyToolsPage /> },
          { path: 'profile', element: <ProfilePage /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
], {
  future: {
    v7_relativeSplatPath: true,
    v7_fetcherPersist: true,
    v7_normalizeFormMethod: true,
    v7_partialHydration: true,
    v7_skipActionErrorRevalidation: true,
  },
});

export default function App() {
  return <RouterProvider router={router} future={{ v7_startTransition: true }} />;
}
