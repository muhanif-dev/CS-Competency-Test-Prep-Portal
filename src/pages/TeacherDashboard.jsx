import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import LoadingSpinner from '../components/LoadingSpinner'
import PageHero from '../components/PageHero'
import PageControls from '../components/teacher/PageControls'
import TeacherQuizEditor from '../components/teacher/TeacherQuizEditor'
import TeacherQuizHighlights from '../components/teacher/TeacherQuizHighlights'
import { buttonClass, errorClass, inputClass, labelClass, panelClass, secondaryButtonClass, successClass } from '../components/teacher/teacherStyles'
import { getTeacherToken, removeTeacherToken, teacherRequest } from '../services/teacherService'

function PublishedQuiz({ quiz, onBack }) {
  const [page, setPage] = useState(1)
  const [refresh, setRefresh] = useState(0)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const path = `/teacher-quiz/${quiz.joinCode}`
  const shareUrl = new URL(path, window.location.origin).href

  useEffect(() => {
    const controller = new AbortController()
    teacherRequest(`/quizzes/${quiz._id}/results`, { params: { page }, signal: controller.signal })
      .then((result) => {
        if (controller.signal.aborted) return
        setData(result)
        setError('')
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message)
      })
    return () => controller.abort()
  }, [quiz._id, page, refresh])

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="break-words text-xl font-bold text-ulm-dark">{quiz.title}</h2>
        <button type="button" onClick={onBack} className={secondaryButtonClass}>Back to quizzes</button>
      </div>
      <div className={`${panelClass} space-y-3`}>
        <label className={labelClass}>
          Student link
          <input className={inputClass} value={shareUrl} readOnly onFocus={(event) => event.currentTarget.select()} />
        </label>
        <p className="break-all text-sm text-gray-700">Join code <code className="font-semibold text-ulm-purple">{quiz.joinCode}</code></p>
        <Link to={path} className="inline-block text-sm font-semibold text-ulm-purple hover:underline">Open student link</Link>
      </div>
      <section className={`${panelClass} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-ulm-dark">Student Results</h2>
          <button type="button" onClick={() => setRefresh((value) => value + 1)} className={secondaryButtonClass}>Refresh results</button>
        </div>
        {error ? <p role="alert" className={errorClass}>{error}</p> : !data ? (
          <p role="status" className="text-sm text-gray-600">Loading results…</p>
        ) : (
          <>
            {data.summary?.studentCount > 0 && <TeacherQuizHighlights summary={data.summary} />}
            {data.results.length === 0 ? <p className="text-sm text-gray-600">No submissions yet.</p> : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-ulm-lavender/40 text-ulm-dark"><tr><th scope="col" className="p-3">Student</th><th scope="col" className="p-3">Score</th><th scope="col" className="p-3">Submitted</th></tr></thead>
                    <tbody className="divide-y divide-ulm-lavender">
                      {data.results.map((item) => (
                        <tr key={item.id}>
                          <td className="p-3"><strong>{item.studentName}</strong>{item.institution && <span className="block text-xs text-gray-600">{item.institution}</span>}</td>
                          <td className="whitespace-nowrap p-3">{item.correct}/{item.total} ({item.percentage}%)</td>
                          <td className="whitespace-nowrap p-3 text-gray-700">{new Date(item.submittedAt).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <PageControls page={data.page} totalPages={data.totalPages} onChange={setPage} />
              </>
            )}
          </>
        )}
      </section>
    </div>
  )
}

function TeacherQuizzes({ teacher }) {
  const [view, setView] = useState({ mode: 'list' })
  const [data, setData] = useState(null)
  const [page, setPage] = useState(1)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [refresh, setRefresh] = useState(0)
  const navigate = useNavigate()

  useEffect(() => {
    if (view.mode !== 'list') return
    const controller = new AbortController()
    teacherRequest('/quizzes', { params: { page }, signal: controller.signal })
      .then((result) => {
        if (controller.signal.aborted) return
        setData(result)
        setPage(result.page)
        setError('')
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message)
      })
    return () => controller.abort()
  }, [view.mode, page, refresh])

  function backToList() {
    setData(null)
    setError('')
    setPage(1)
    setView({ mode: 'list' })
  }

  async function openQuiz(id) {
    setPending(true)
    setNotice('')
    setError('')
    try {
      const { quiz } = await teacherRequest(`/quizzes/${id}`)
      setView({ mode: quiz.status === 'published' ? 'published' : 'edit', quiz })
    } catch (err) {
      setError(err.message)
    } finally {
      setPending(false)
    }
  }

  async function removeQuiz(quiz) {
    const publishedNotice = quiz.status === 'published' ? ' Students will lose access to the quiz link.' : ''
    if (!window.confirm(`Remove “${quiz.title}” from My Quizzes?${publishedNotice}`)) return

    setPending(true)
    setNotice('')
    setError('')
    try {
      const result = await teacherRequest(`/quizzes/${quiz._id}`, { method: 'DELETE' })
      setNotice(result.message)
      setData(null)
      setRefresh((value) => value + 1)
    } catch (err) {
      setError(err.message)
    } finally {
      setPending(false)
    }
  }

  function onSaved(quiz) {
    setNotice(quiz.status === 'published' ? 'Quiz published. Share the student link below.' : 'Draft saved.')
    setView({ mode: quiz.status === 'published' ? 'published' : 'edit', quiz })
  }

  return (
    <>
      <PageHero title="Teacher Dashboard" subtitle={teacher.fullName} />
      <section className="mx-auto max-w-6xl space-y-5 px-4 py-8 sm:px-6 sm:py-12">
        <div className="flex justify-end">
          <button type="button" className={secondaryButtonClass} onClick={() => {
            removeTeacherToken()
            navigate('/teacher/login', { replace: true })
          }}>Sign out</button>
        </div>
        {notice && <p role="status" className={successClass}>{notice}</p>}
        {view.mode === 'edit' && <TeacherQuizEditor key={view.quiz?._id || 'new'} quiz={view.quiz} onSaved={onSaved} onBack={backToList} />}
        {view.mode === 'published' && <PublishedQuiz key={view.quiz._id} quiz={view.quiz} onBack={backToList} />}
        {view.mode === 'list' && (
          <section className={`${panelClass} space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-ulm-dark">My Quizzes</h2>
              <button type="button" className={buttonClass} disabled={pending} onClick={() => {
                setNotice('')
                setView({ mode: 'edit' })
              }}>Create quiz</button>
            </div>
            {error && <p role="alert" className={errorClass}>{error} <button type="button" onClick={() => setRefresh((value) => value + 1)} className="font-semibold underline">Retry</button></p>}
            {!data && !error && <p role="status" className="text-sm text-gray-600">Loading quizzes…</p>}
            {data?.quizzes.length === 0 && <p className="text-sm text-gray-600">You haven’t created a quiz yet.</p>}
            {data && (
              <>
                <ul className="divide-y divide-ulm-lavender">
                  {data.quizzes.map((quiz) => (
                    <li key={quiz._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="break-words font-semibold text-ulm-dark">{quiz.title}</p>
                        <p className="text-sm capitalize text-gray-600">{quiz.status}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button type="button" className={secondaryButtonClass} disabled={pending} onClick={() => openQuiz(quiz._id)}>
                          {quiz.status === 'published' ? 'View quiz' : 'Edit draft'}
                        </button>
                        <button type="button" disabled={pending} onClick={() => removeQuiz(quiz)} aria-label={`Remove quiz ${quiz.title}`}
                          className="rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50">
                          Remove
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
                <PageControls page={data.page} totalPages={data.totalPages} onChange={setPage} disabled={pending} />
              </>
            )}
          </section>
        )}
      </section>
    </>
  )
}

export default function TeacherDashboard() {
  const token = getTeacherToken()
  const [teacher, setTeacher] = useState(null)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    if (!token) return
    const controller = new AbortController()
    teacherRequest('/me', { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return
        setTeacher(data.teacher)
        setError('')
      })
      .catch((err) => {
        if (controller.signal.aborted) return
        if (err.status === 401 || err.status === 403) removeTeacherToken()
        setError(err.message)
      })
    return () => controller.abort()
  }, [token, retry])

  if (!token) return <Navigate to="/teacher/login" replace />
  if (error) return (
    <div className="mx-auto max-w-xl p-6">
      <p role="alert" className={errorClass}>{error} <button type="button" onClick={() => setRetry((value) => value + 1)} className="font-semibold underline">Retry</button></p>
    </div>
  )
  if (!teacher) return <div className="py-12"><LoadingSpinner label="Checking teacher session…" /></div>
  return <TeacherQuizzes teacher={teacher} />
}
