import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import Layout from './components/layout/Layout'
import LoadingSpinner from './components/LoadingSpinner'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider } from './context/AuthContext'
import { QuizProvider } from './context/QuizContext'
import About from './pages/About'
import AdminRoute from './pages/AdminRoute'
import AIQuiz from './pages/AIQuiz'
import CompetencyDetail from './pages/CompetencyDetail'
import DBQuiz from './pages/DBQuiz'
import Home from './pages/Home'
import Leaderboard from './pages/Leaderboard'
import LiveQuiz from './pages/LiveQuiz'
import PracticeSetup from './pages/PracticeSetup'
import Projects from './pages/Projects'
import QuizPage from './pages/Quiz'
import QuizSetup from './pages/QuizSetup'
import Result from './pages/Result'
import StudentDashboard from './pages/StudentDashboard'
import StudentLogin from './pages/StudentLogin'
import StudentRegister from './pages/StudentRegister'

const TeacherAccess = lazy(() => import('./pages/TeacherAccess'))
const TeacherDashboard = lazy(() => import('./pages/TeacherDashboard'))
const TeacherLogin = lazy(() => import('./pages/TeacherLogin'))
const TeacherQuizJoin = lazy(() => import('./pages/TeacherQuizJoin'))

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <QuizProvider>
          <Routes>
            <Route path="/" element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="competencies" element={<Navigate to="/" replace />} />
              <Route path="competencies/:competencyId" element={<CompetencyDetail />} />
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

              <Route element={<Suspense fallback={<div className="py-12"><LoadingSpinner label="Loading…" /></div>}><Outlet /></Suspense>}>
                <Route path="teacher" element={<Navigate to="/teacher/login" replace />} />
                <Route path="teacher/request" element={<TeacherAccess />} />
                <Route path="teacher/login" element={<TeacherLogin />} />
                <Route path="teacher/dashboard" element={<TeacherDashboard />} />
                <Route path="teacher-quiz" element={<TeacherQuizJoin />} />
                <Route path="teacher-quiz/:code" element={<ProtectedRoute><TeacherQuizJoin /></ProtectedRoute>} />
              </Route>

              {/* Protected student pages */}
              <Route
                path="dashboard"
                element={
                  <ProtectedRoute>
                    <StudentDashboard />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </QuizProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
