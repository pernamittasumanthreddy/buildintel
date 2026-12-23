import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { AppLayout } from '@/layouts/AppLayout';
import { LandingPage } from '@/pages/LandingPage';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { ProjectsPage } from '@/pages/ProjectsPage';
import { ProjectDetailPage } from '@/pages/ProjectDetailPage';
import { InventoryPage } from '@/pages/InventoryPage';
import { LabourPage } from '@/pages/LabourPage';
import { EquipmentPage } from '@/pages/EquipmentPage';
import { BudgetsPage } from '@/pages/BudgetsPage';
import { SchedulingPage } from '@/pages/SchedulingPage';
import { ProgressPage } from '@/pages/ProgressPage';
import { ContractorsPage } from '@/pages/ContractorsPage';
import { DocumentsPage } from '@/pages/DocumentsPage';
import { FinancialAnalyticsPage } from '@/pages/FinancialAnalyticsPage';
import { AIPredictionsPage } from '@/pages/AIPredictionsPage';
import { NotificationsPage } from '@/pages/NotificationsPage';
import { AdminPage } from '@/pages/AdminPage';
import { SettingsPage } from '@/pages/SettingsPage';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-offwhite">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-charcoal/20 border-t-safety" />
      </div>
    );
  }
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />;
};

export const App: React.FC = () => (
  <ErrorBoundary>
    <MotionConfig reducedMotion="user">
      <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/:id" element={<ProjectDetailPage />} />
            <Route path="/inventory" element={<InventoryPage />} />
            <Route path="/labour" element={<LabourPage />} />
            <Route path="/equipment" element={<EquipmentPage />} />
            <Route path="/budgets" element={<BudgetsPage />} />
            <Route path="/scheduling" element={<SchedulingPage />} />
            <Route path="/progress" element={<ProgressPage />} />
            <Route path="/contractors" element={<ContractorsPage />} />
            <Route path="/documents" element={<DocumentsPage />} />
            <Route path="/analytics" element={<FinancialAnalyticsPage />} />
            <Route path="/ai-predictions" element={<AIPredictionsPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  </MotionConfig>
  </ErrorBoundary>
);

export default App;
