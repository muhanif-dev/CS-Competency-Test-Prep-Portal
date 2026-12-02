import { Check, Clock, Play } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import LoadingSpinner from '../components/LoadingSpinner'
import PageHero from '../components/PageHero'
import ProgressBar from '../components/ProgressBar'
import QuizOption from '../components/QuizOption'
import { buttonClass, errorClass, inputClass, labelClass, panelClass, secondaryButtonClass } from '../components/teacher/teacherStyles'
import { useAuth } from '../context/AuthContext'
import { getCompetencyById } from '../data/competencies'
import { studentTeacherQuizRequest } from '../services/teacherService'

const ANSWER_KEYS = { A: 'A', B: 'B', C: 'C', D: 'D', 1: 'A', 2: 'B', 3: 'C', 4: 'D' }

function EnterCode() {
  const navigate = useNavigate()
  const [error, setError] = useState('')

  function join(event) {
    event.preventDefault()
    const code = String(new FormData(event.currentTarget).get('code') || '').trim()
    if (!/^[\w-]{16}$/.test(code)) {
      setError('Enter the 16-character code from your teacher.')
      return
    }
    navigate(`/teacher-quiz/${code}`)
  }

  return (
    <>
      <PageHero title="Join a Teacher Quiz" />
      <section className="mx-auto max-w-lg px-4 py-8 sm:px-6 sm:py-12">
        <form onSubmit={join} className={`${panelClass} space-y-4`}>
          <label className={labelClass}>
            Join code
            <input name="code" maxLength={20} autoComplete="off" spellCheck={false} autoCapitalize="none" required className={inputClass} />
          </label>
          {error && <p role="alert" className={errorClass}>{error}</p>}
          <button type="submit" className={`${buttonClass} w-full`}>Open quiz</button>
        </form>
      </section>
    </>
  )
}

function readTimedProgress(storageKey, total) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey))
    if (!Number.isInteger(saved?.index) || saved.index < 0 || saved.index > total) return null
    if (saved.index < total && !Number.isFinite(saved.deadline)) return null
    if (!Array.isArray(saved.answers) || saved.answers.length !== total) return null
    return saved
  } catch {
    return null
  }
}

function secondsUntil(deadline) {
  return Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
}

function QuestionTimer({ deadline, onExpire }) {
  const [secondsLeft, setSecondsLeft] = useState(() => secondsUntil(deadline))

  useEffect(() => {
    const tick = () => {
      const remaining = secondsUntil(deadline)
      setSecondsLeft(remaining)
      if (remaining === 0) {
        window.clearInterval(interval)
        onExpire()
      }
    }
    const interval = window.setInterval(tick, 200)
    document.addEventListener('visibilitychange', tick)
    tick()
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [deadline, onExpire])

  return (
    <span role="timer" className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 tabular-nums ${secondsLeft <= 5 ? 'bg-red-50 text-red-700' : 'bg-ulm-lavender/40 text-ulm-purple'}`}>
      <Clock aria-hidden="true" className="h-4 w-4" />
      {secondsLeft}s left
    </span>
  )
}

function StudentQuiz({ code }) {
  const { student } = useAuth()
  const storageKey = `cs_prep_teacher_quiz_progress:${student._id}:${code}`
  const [quiz, setQuiz] = useState(null)
  const [result, setResult] = useState(null)
  const [progress, setProgress] = useState(null)
  const [loading, setLoading] = useState(true)
  const [pending, setPending] = useState(false)
  const submitting = useRef(false)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const secondsPerQuestion = quiz?.secondsPerQuestion
  const total = quiz?.questions.length ?? 0
  const index = progress?.index ?? 0
  const finished = total > 0 && index === total
  const question = progress && quiz?.questions[index]

  useEffect(() => {
    const controller = new AbortController()
    studentTeacherQuizRequest(code, { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return
        setQuiz(data.quiz)
        setResult(data.result)
        const questionTotal = data.quiz.questions.length
        setProgress(data.quiz.secondsPerQuestion ? readTimedProgress(storageKey, questionTotal) : {
          index: 0, answers: Array(questionTotal).fill(null), deadline: null,
        })
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [code, retry, storageKey])

  useEffect(() => {
    if (!secondsPerQuestion) return
    try {
      if (result) sessionStorage.removeItem(storageKey)
      else if (progress) sessionStorage.setItem(storageKey, JSON.stringify(progress))
    } catch {
      // The quiz can continue when browser storage is unavailable.
    }
  }, [progress, result, secondsPerQuestion, storageKey])

  const submitAnswers = useCallback(async (answers) => {
    if (submitting.current) return
    submitting.current = true
    setPending(true)
    setError('')
    try {
      const saved = await studentTeacherQuizRequest(code, { method: 'POST', data: { answers } })
      setResult(saved.result)
    } catch (err) {
      setError(err.message)
    } finally {
      submitting.current = false
      setPending(false)
    }
  }, [code])

  useEffect(() => {
    if (!finished || result) return
    const submission = window.setTimeout(() => submitAnswers(progress.answers), 0)
    return () => window.clearTimeout(submission)
  }, [finished, progress, result, submitAnswers])

  const advance = useCallback((answer = null) => {
    const now = Date.now()
    const nextIndex = index + 1
    const deadline = secondsPerQuestion && nextIndex < total ? now + secondsPerQuestion * 1000 : null
    setProgress((current) => {
      if (current?.index !== index) return current
      const accepted = answer && (!current.deadline || now < current.deadline)
      const answers = accepted ? current.answers.map((choice, i) => i === index ? answer : choice) : current.answers
      return { index: nextIndex, deadline, answers }
    })
  }, [index, total, secondsPerQuestion])

  useEffect(() => {
    if (!question || result || pending) return
    function handleKeyDown(event) {
      if (event.repeat || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return
      const target = event.target
      if (target instanceof HTMLElement && (target.isContentEditable || target.matches('input, textarea, select'))) return
      const answer = ANSWER_KEYS[event.key.toUpperCase()]
      if (!question.options.some((option) => option.id === answer)) return
      event.preventDefault()
      advance(answer)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [question, result, pending, advance])

  function startTimedQuiz() {
    setProgress({ index: 0, answers: Array(total).fill(null), deadline: Date.now() + secondsPerQuestion * 1000 })
  }

  function confirmSubmission() {
    const unanswered = total - answered
    const message = unanswered ? `Submit the quiz with ${unanswered} unanswered question(s)?` : 'Submit your answers?'
    if (window.confirm(message)) advance()
  }

  const answered = progress?.answers.filter((answer) => answer !== null).length ?? 0
  const previousAnswer = progress?.answers[index - 1]

  return (
    <>
      <PageHero title={quiz?.title || 'Teacher Quiz'} subtitle={quiz?.description} />
      <section className="mx-auto max-w-3xl space-y-5 px-4 py-8 sm:px-6 sm:py-12">
        {loading && <LoadingSpinner label="Loading quiz…" />}
        {error && <p role="alert" className={errorClass}>{error}</p>}
        {!quiz && !loading && (
          <div className="flex flex-wrap gap-2">
            <Link to="/teacher-quiz" className={secondaryButtonClass}>Enter a different code</Link>
            <button type="button" className={secondaryButtonClass} onClick={() => {
              setError('')
              setLoading(true)
              setRetry((value) => value + 1)
            }}>Retry</button>
          </div>
        )}
        {quiz && secondsPerQuestion && !result && !progress && (
          <div className={`${panelClass} space-y-4`}>
            <p className="font-semibold text-ulm-dark">{secondsPerQuestion} seconds per question</p>
            <p className="text-sm text-gray-700">When time runs out, the quiz moves to the next question. The last question’s timer submits your answers.</p>
            <button type="button" className={`${buttonClass} quiz-start-button gap-2`} onClick={startTimedQuiz}>
              <Play aria-hidden="true" className="quiz-start-icon h-4 w-4 fill-current" />
              Start quiz
            </button>
          </div>
        )}
        {finished && !result && (
          error && !pending ? (
            <button type="button" className={buttonClass} onClick={() => submitAnswers(progress.answers)}>Retry submission</button>
          ) : <LoadingSpinner label="Submitting quiz…" />
        )}
        {result ? (
          <div className={`${panelClass} quiz-result-enter space-y-3 text-center`} role="status">
            <div className="quiz-result-mark mx-auto grid h-12 w-12 place-items-center rounded-full bg-emerald-50 text-emerald-700" aria-hidden="true">
              <Check className="h-6 w-6" />
            </div>
            <h2 className="text-xl font-bold text-ulm-dark">Quiz Submitted</h2>
            <p className="quiz-result-score text-3xl font-bold text-ulm-purple">{result.correct} / {result.total}</p>
            <p className="text-sm text-gray-700">{result.percentage}% correct</p>
            <Link to="/teacher-quiz" className={secondaryButtonClass}>Join another quiz</Link>
          </div>
        ) : question && (
          <div className={`${panelClass} space-y-5`}>
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium text-gray-700">
              <span aria-live="polite">Question {index + 1} of {total}</span>
              <div className="flex flex-wrap items-center gap-3">
                {previousAnswer && (
                  <span key={index} className="quiz-answer-confirm inline-flex items-center gap-1 rounded-md bg-ulm-lavender/50 px-2 py-1 text-xs font-semibold text-ulm-purple">
                    <Check aria-hidden="true" className="h-3.5 w-3.5" />
                    {previousAnswer} recorded
                  </span>
                )}
                <span>{answered} answered</span>
                {progress.deadline && <QuestionTimer key={index} deadline={progress.deadline} onExpire={advance} />}
              </div>
            </div>
            <ProgressBar current={index} total={total} showLabel={false} />
            <div>
              <p className="mb-2 text-xs font-semibold text-ulm-purple">{getCompetencyById(question.competencyId)?.name}</p>
              <h2 key={index} className="quiz-question-enter whitespace-pre-wrap break-words text-lg font-bold text-ulm-dark">{question.question}</h2>
            </div>
            <div className="space-y-2" aria-label="Answer choices">
              {question.options.map((option) => (
                <QuizOption key={option.id} option={option} selected={progress.answers[index]} disabled={pending} onSelect={advance} />
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-gray-600">Press A–D or 1–4 to answer.</p>
              {index < total - 1 ? (
                <button type="button" className={secondaryButtonClass} onClick={() => advance()}>Skip question</button>
              ) : <button type="button" className={buttonClass} disabled={pending} onClick={confirmSubmission}>{pending ? 'Submitting…' : 'Submit quiz'}</button>}
            </div>
          </div>
        )}
      </section>
    </>
  )
}

export default function TeacherQuizJoin() {
  const { code } = useParams()
  return code ? <StudentQuiz key={code} code={code} /> : <EnterCode />
}
