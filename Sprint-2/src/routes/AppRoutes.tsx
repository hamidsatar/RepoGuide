import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PublicLayout } from '../layouts/PublicLayout';
import { WorkspaceLayout } from '../layouts/WorkspaceLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { AdminRoute } from './AdminRoute';

import { LandingPage } from '../pages/public/LandingPage';
import { LoginPage } from '../pages/public/LoginPage';
import { RegisterPage } from '../pages/public/RegisterPage';

import { DashboardPage } from '../pages/workspace/DashboardPage';
import { RepositoriesPage } from '../pages/workspace/RepositoriesPage';
import { AddRepositoryPage } from '../pages/workspace/AddRepositoryPage';
import { RepositoryDetailPage } from '../pages/workspace/RepositoryDetailPage';
import { AnalysisHistoryPage } from '../pages/workspace/AnalysisHistoryPage';
import { AnalysisReportDetailPage } from '../pages/workspace/AnalysisReportDetailPage';
import { ConversationWorkspacePage } from '../pages/workspace/ConversationWorkspacePage';
import { ProfileSettingsPage } from '../pages/workspace/ProfileSettingsPage';

import { UserManagementPage } from '../pages/admin/UserManagementPage';

export function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Pages */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        {/* Protected User Workspace */}
        <Route element={<ProtectedRoute />}>
          <Route element={<WorkspaceLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/repositories" element={<RepositoriesPage />} />
            <Route path="/repositories/new" element={<AddRepositoryPage />} />
            <Route path="/repositories/:repositoryId" element={<RepositoryDetailPage />} />
            <Route path="/analysis" element={<AnalysisHistoryPage />} />
            <Route path="/analysis/reports/:reportId" element={<AnalysisReportDetailPage />} />
            <Route path="/assistant" element={<ConversationWorkspacePage />} />
            <Route path="/profile" element={<ProfileSettingsPage />} />

            {/* Clean redirects from retired duplicate routes */}
            <Route path="/analysis/history" element={<Navigate to="/analysis" replace />} />
            <Route path="/architecture" element={<Navigate to="/analysis" replace />} />
            <Route path="/onboarding" element={<Navigate to="/analysis" replace />} />
            <Route path="/conversations" element={<Navigate to="/assistant" replace />} />
            <Route path="/conversations/history" element={<Navigate to="/assistant" replace />} />

            {/* Admin-Only User Management */}
            <Route element={<AdminRoute />}>
              <Route path="/admin/users" element={<UserManagementPage />} />
              <Route path="/admin" element={<Navigate to="/admin/users" replace />} />
              <Route path="/admin/overview" element={<Navigate to="/admin/users" replace />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
