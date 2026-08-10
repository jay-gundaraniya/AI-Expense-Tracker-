import { Routes, Route, Navigate } from 'react-router-dom';
import Dashboard from '@/pages/Dashboard';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import NotFound from '@/pages/NotFound';
import Income from '@/pages/Income';
import Expenses from '@/pages/Expenses';
import Profile from '@/pages/Profile';
import AIInsights from '@/pages/AIInsights';
import Reports from '@/pages/Reports';
import ProtectedRoute from '@/components/ProtectedRoute';
import DashboardLayout from '@/components/DashboardLayout';

/**
 * Wraps a page inside ProtectedRoute + DashboardLayout
 */
const ProtectedDashboardPage = ({ children }) => (
  <ProtectedRoute>
    <DashboardLayout>{children}</DashboardLayout>
  </ProtectedRoute>
);

const AppRoutes = () => {
  return (
    <Routes>
      {/* Protected dashboard routes */}
      <Route
        path="/"
        element={
          <ProtectedDashboardPage>
            <Dashboard />
          </ProtectedDashboardPage>
        }
      />
      <Route
        path="/income"
        element={
          <ProtectedDashboardPage>
            <Income />
          </ProtectedDashboardPage>
        }
      />
      <Route
        path="/expenses"
        element={
          <ProtectedDashboardPage>
            <Expenses />
          </ProtectedDashboardPage>
        }
      />
      <Route
        path="/insights"
        element={
          <ProtectedDashboardPage>
            <AIInsights />
          </ProtectedDashboardPage>
        }
      />
      <Route
        path="/reports"
        element={
          <ProtectedDashboardPage>
            <Reports />
          </ProtectedDashboardPage>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedDashboardPage>
            <Profile />
          </ProtectedDashboardPage>
        }
      />

      {/* Public routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/404" element={<NotFound />} />
      <Route path="*" element={<Navigate to="/404" replace />} />
    </Routes>
  );
};

export default AppRoutes;
