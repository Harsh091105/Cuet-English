import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { ChaptersPage } from './pages/ChaptersPage';
import { ChapterDetailPage } from './pages/ChapterDetailPage';
import { VocabularyPage } from './pages/VocabularyPage';
import { ReadingComprehensionPage } from './pages/ReadingComprehensionPage';
import { PyqRepositoryPage } from './pages/PyqRepositoryPage';
import { MockHubPage } from './pages/MockHubPage';
import { ExamSimulatorPage } from './pages/ExamSimulatorPage';
import { TestResultPage } from './pages/TestResultPage';
import { MistakeNotebookPage } from './pages/MistakeNotebookPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { StudyPlanPage } from './pages/StudyPlanPage';
import { SrccTrackerPage } from './pages/SrccTrackerPage';
import { AiTutorPage } from './pages/AiTutorPage';
import { AdminPage } from './pages/AdminPage';

function ProtectedRoute({
  children,
  adminOnly = false,
}: {
  children: React.ReactNode;
  adminOnly?: boolean;
}) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
        Loading CUET English Preparation Portal...
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && user.role !== 'ADMIN') return <Navigate to="/" replace />;
  return <>{children}</>;
}

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />

            {/* Full-screen distraction-free CBT Simulator matching screenshot */}
            <Route
              path="/exam/:attemptId"
              element={
                <ProtectedRoute>
                  <ExamSimulatorPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <Layout>
                    <DashboardPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/chapters"
              element={
                <ProtectedRoute>
                  <Layout>
                    <ChaptersPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/chapters/:slug"
              element={
                <ProtectedRoute>
                  <Layout>
                    <ChapterDetailPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/vocabulary"
              element={
                <ProtectedRoute>
                  <Layout>
                    <VocabularyPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/rc"
              element={
                <ProtectedRoute>
                  <Layout>
                    <ReadingComprehensionPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/pyqs"
              element={
                <ProtectedRoute>
                  <Layout>
                    <PyqRepositoryPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/mocks"
              element={
                <ProtectedRoute>
                  <Layout>
                    <MockHubPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/results/:attemptId"
              element={
                <ProtectedRoute>
                  <Layout>
                    <TestResultPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/mistakes"
              element={
                <ProtectedRoute>
                  <Layout>
                    <MistakeNotebookPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/analytics"
              element={
                <ProtectedRoute>
                  <Layout>
                    <AnalyticsPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/study-plan"
              element={
                <ProtectedRoute>
                  <Layout>
                    <StudyPlanPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/srcc-tracker"
              element={
                <ProtectedRoute>
                  <Layout>
                    <SrccTrackerPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/tutor"
              element={
                <ProtectedRoute>
                  <Layout>
                    <AiTutorPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute adminOnly>
                  <Layout>
                    <AdminPage />
                  </Layout>
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
