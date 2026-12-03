import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import Layout from './components/layout/Layout'
import GoogleAnalytics from './components/GoogleAnalytics'
import LoadingSpinner from './components/LoadingSpinner'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider } from './context/AuthContext'
import { QuizProvider } from './context/QuizContext'
import Home from './pages/Home'
import NotFound from './pages/NotFound'
import SeoHead from './seo/SeoHead'
import { MOCK_PATH } from './seo/routes.js'

const About = lazy(() => import('./pages/About'))
const AdminRoute = lazy(() => import('./pages/AdminRoute'))
const AIQuiz = lazy(() => import('./pages/AIQuiz'))
const Competencies = lazy(() => import('./pages/Competencies'))
const CompetencyDetail = lazy(() => import('./pages/CompetencyDetail'))
const DBQuiz = lazy(() => import('./pages/DBQuiz'))
const Leaderboard = lazy(() => import('./pages/Leaderboard'))
const LiveQuiz = lazy(() => import('./pages/LiveQuiz'))
const MockTest = lazy(() => import('./pages/MockTest'))
const PracticeSetup = lazy(() => import('./pages/PracticeSetup'))
const Projects = lazy(() => import('./pages/Projects'))
const QuizPage = lazy(() => import('./pages/Quiz'))
const QuizSetup = lazy(() => import('./pages/QuizSetup'))
const Result = lazy(() => import('./pages/Result'))
const StudentDashboard = lazy(() => import('./pages/StudentDashboard'))
const StudentLogin = lazy(() => import('./pages/StudentLogin'))
const StudentRegister = lazy(() => import('./pages/StudentRegister'))
const TeacherAccess = lazy(() => import('./pages/TeacherAccess'))
const TeacherDashboard = lazy(() => import('./pages/TeacherDashboard'))
const TeacherLogin = lazy(() => import('./pages/TeacherLogin'))
const TeacherQuizJoin = lazy(() => import('./pages/TeacherQuizJoin'))

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
      <GoogleAnalytics />
    </BrowserRouter>
  )
}

export function AppRoutes() {
  return (
    <AuthProvider>
      <QuizProvider>
        <SeoHead />
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route element={<Suspense fallback={<div className="py-12"><LoadingSpinner label="Loading…" /></div>}><Outlet /></Suspense>}>
              <Route index element={<Home />} />
              <Route path="competencies" element={<Competencies />} />
              <Route path="competencies/:competencyId" element={<CompetencyDetail />} />
              <Route path={MOCK_PATH} element={<MockTest />} />
              <Route path="live-quiz" element={<LiveQuiz />} />

              {/* Admin — no nav link; self-manages auth internally */}
              <Route path="admin" element={<AdminRoute />} />
              <Route path="admin/live-quiz" element={<AdminRoute />} />

              {/* Quiz flows */}
              <Route path="quiz/setup" element={<QuizSetup />} />
              <Route path="practice/setup" element={<PracticeSetup />} />
              <Route path="quiz/ai" element={<AIQuiz />} />
              <Route path="quiz/db" element={<DBQuiz />} />
              <Route path="quiz" element={<QuizPage />} />
              <Route path="result" element={<Result />} />

              {/* Public pages */}
              <Route path="projects" element={<Projects />} />
              <Route path="about" element={<About />} />
              <Route path="leaderboard" element={<Leaderboard />} />

              {/* Auth pages */}
              <Route path="login" element={<StudentLogin />} />
              <Route path="register" element={<StudentRegister />} />

              <Route path="teacher" element={<Navigate to="/teacher/login" replace />} />
              <Route path="teacher/request" element={<TeacherAccess />} />
              <Route path="teacher/login" element={<TeacherLogin />} />
              <Route path="teacher/dashboard" element={<TeacherDashboard />} />
              <Route path="teacher-quiz" element={<TeacherQuizJoin />} />
              <Route path="teacher-quiz/:code" element={<ProtectedRoute><TeacherQuizJoin /></ProtectedRoute>} />

              {/* Protected student pages */}
              <Route
                path="dashboard"
                element={
                  <ProtectedRoute>
                    <StudentDashboard />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<NotFound />} />
            </Route>
          </Route>
        </Routes>
      </QuizProvider>
    </AuthProvider>
  )
}
