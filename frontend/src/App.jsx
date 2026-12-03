import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import LearnerDashboard from './pages/LearnerDashboard';
import ProfilePage from './pages/ProfilePage';
import CompetencyFrameworkPage from './pages/CompetencyFrameworkPage';
import AssessmentPage from './pages/AssessmentPage';
import SkillGapPage from './pages/SkillGapPage';
import RecommendationsPage from './pages/RecommendationsPage';
import PathwaysPage from './pages/PathwaysPage';
import AssistantPage from './pages/AssistantPage';
import AdminDashboard from './pages/AdminDashboard';

function WorkspaceRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-stone-500">Loading SkillAI Workspace...</div>;
  }
  if (roles && !roles.includes(user?.role)) {
    return <Navigate to="/dashboard" replace />;
  }
  return <Layout>{children}</Layout>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route
            path="/dashboard"
            element={
              <WorkspaceRoute>
                <LearnerDashboard />
              </WorkspaceRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <WorkspaceRoute>
                <ProfilePage />
              </WorkspaceRoute>
            }
          />
          <Route
            path="/competencies"
            element={
              <WorkspaceRoute>
                <CompetencyFrameworkPage />
              </WorkspaceRoute>
            }
          />
          <Route
            path="/assessment"
            element={
              <WorkspaceRoute>
                <AssessmentPage />
              </WorkspaceRoute>
            }
          />
          <Route
            path="/skill-gaps"
            element={
              <WorkspaceRoute>
                <SkillGapPage />
              </WorkspaceRoute>
            }
          />
          <Route
            path="/recommendations"
            element={
              <WorkspaceRoute>
                <RecommendationsPage />
              </WorkspaceRoute>
            }
          />
          <Route
            path="/pathways"
            element={
              <WorkspaceRoute>
                <PathwaysPage />
              </WorkspaceRoute>
            }
          />
          <Route
            path="/assistant"
            element={
              <WorkspaceRoute>
                <AssistantPage />
              </WorkspaceRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <WorkspaceRoute roles={['Administrator', 'Trainer']}>
                <AdminDashboard />
              </WorkspaceRoute>
            }
          />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
