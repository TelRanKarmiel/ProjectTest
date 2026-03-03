import React, { useCallback } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { Layout } from './components/Layout';
import { NurseDashboard } from './pages/NurseDashboard';
import { DoctorDashboard } from './pages/DoctorDashboard';
import { AdminConsole } from './pages/AdminConsole';
import { useNotifications } from './notifications/useNotifications';

const RequireAuth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { loading, accessToken, login } = useAuth();
  if (loading) return <div>Loading...</div>;
  if (!accessToken) {
    login();
    return <div>Redirecting to login...</div>;
  }
  return <>{children}</>;
};

const NursePage: React.FC = () => {
  const refresh = useCallback(() => {
    // For now, rely on NurseDashboard useEffect refetch when dependencies change.
  }, []);
  useNotifications(refresh);
  return (
    <Layout>
      <NurseDashboard />
    </Layout>
  );
};

const DoctorPage: React.FC = () => (
  <Layout>
    <DoctorDashboard />
  </Layout>
);

const AdminPage: React.FC = () => (
  <Layout>
    <AdminConsole />
  </Layout>
);

const Landing: React.FC = () => {
  const { roles } = useAuth();
  if (roles.includes('NURSE')) return <Navigate to="/nurse" replace />;
  if (roles.includes('DOCTOR')) return <Navigate to="/doctor" replace />;
  if (roles.includes('ADMIN')) return <Navigate to="/admin" replace />;
  return <div>No role assigned.</div>;
};

export const AppRoot: React.FC = () => (
  <AuthProvider>
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <RequireAuth>
              <Landing />
            </RequireAuth>
          }
        />
        <Route
          path="/nurse"
          element={
            <RequireAuth>
              <NursePage />
            </RequireAuth>
          }
        />
        <Route
          path="/doctor"
          element={
            <RequireAuth>
              <DoctorPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin"
          element={
            <RequireAuth>
              <AdminPage />
            </RequireAuth>
          }
        />
      </Routes>
    </BrowserRouter>
  </AuthProvider>
);

