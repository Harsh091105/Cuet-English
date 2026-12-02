import React, { Suspense, lazy, type ComponentType } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';

function lazyPage<T extends Record<string, unknown>, K extends keyof T>(
  loader: () => Promise<T>,
  exportName: K
) {
  return lazy(async () => {
    const mod = await loader();
    return { default: mod[exportName] as ComponentType };
  });
}

const DashboardPage = lazyPage(() => import('./pages/DashboardPage'), 'DashboardPage');
const ChaptersPage = lazyPage(() => import('./pages/ChaptersPage'), 'ChaptersPage');
const ChapterDetailPage = lazyPage(() => import('./pages/ChapterDetailPage'), 'ChapterDetailPage');
const VocabularyPage = lazyPage(() => import('./pages/VocabularyPage'), 'VocabularyPage');
const ReadingComprehensionPage = lazyPage(
  () => import('./pages/ReadingComprehensionPage'),
  'ReadingComprehensionPage'
);
const PyqRepositoryPage = lazyPage(() => import('./pages/PyqRepositoryPage'), 'PyqRepositoryPage');
const MockHubPage = lazyPage(() => import('./pages/MockHubPage'), 'MockHubPage');
const ExamSimulatorPage = lazyPage(() => import('./pages/ExamSimulatorPage'), 'ExamSimulatorPage');
const TestResultPage = lazyPage(() => import('./pages/TestResultPage'), 'TestResultPage');
const MistakeNotebookPage = lazyPage(
  () => import('./pages/MistakeNotebookPage'),
  'MistakeNotebookPage'
);
const AnalyticsPage = lazyPage(() => import('./pages/AnalyticsPage'), 'AnalyticsPage');
const StudyPlanPage = lazyPage(() => import('./pages/StudyPlanPage'), 'StudyPlanPage');
const SrccTrackerPage = lazyPage(() => import('./pages/SrccTrackerPage'), 'SrccTrackerPage');
const AiTutorPage = lazyPage(() => import('./pages/AiTutorPage'), 'AiTutorPage');
const AdminPage = lazyPage(() => import('./pages/AdminPage'), 'AdminPage');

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
          <Suspense
            fallback={
              <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
                Loading CUET English Portal...
              </div>
            }
          >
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
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
