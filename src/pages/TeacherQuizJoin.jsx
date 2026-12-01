import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import LoadingSpinner from '../components/LoadingSpinner'
import PageHero from '../components/PageHero'
import QuizOption from '../components/QuizOption'
import { buttonClass, errorClass, inputClass, labelClass, panelClass, secondaryButtonClass } from '../components/teacher/teacherStyles'
import { getCompetencyById } from '../data/competencies'
import { studentTeacherQuizRequest } from '../services/teacherService'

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

function StudentQuiz({ code }) {
  const [quiz, setQuiz] = useState(null)
  const [result, setResult] = useState(null)
  const [answers, setAnswers] = useState([])
  const [index, setIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    studentTeacherQuizRequest(code, { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return
        setQuiz(data.quiz)
        setResult(data.result)
        setAnswers(Array(data.quiz.questions.length).fill(null))
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [code, retry])

  async function submit() {
    const unanswered = answers.filter((answer) => answer === null).length
    const message = unanswered ? `Submit the quiz with ${unanswered} unanswered question(s)?` : 'Submit your answers?'
    if (!window.confirm(message)) return
    setPending(true)
    setError('')
    try {
      const saved = await studentTeacherQuizRequest(code, { method: 'POST', data: { answers } })
      setResult(saved.result)
    } catch (err) {
      setError(err.message)
    } finally {
      setPending(false)
    }
  }

  const question = quiz?.questions[index]
  const answered = answers.filter((answer) => answer !== null).length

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
        {result ? (
          <div className={`${panelClass} space-y-3 text-center`} role="status">
            <h2 className="text-xl font-bold text-ulm-dark">Quiz Submitted</h2>
            <p className="text-3xl font-bold text-ulm-purple">{result.correct} / {result.total}</p>
            <p className="text-sm text-gray-700">{result.percentage}% correct</p>
            <Link to="/teacher-quiz" className={secondaryButtonClass}>Join another quiz</Link>
          </div>
        ) : question && (
          <div className={`${panelClass} space-y-5`}>
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium text-gray-700">
              <span>Question {index + 1} of {quiz.questions.length}</span>
              <span>{answered} answered</span>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold text-ulm-purple">{getCompetencyById(question.competencyId)?.name}</p>
              <h2 className="whitespace-pre-wrap break-words text-lg font-bold text-ulm-dark">{question.question}</h2>
            </div>
            <div className="space-y-2" aria-label="Answer choices">
              {question.options.map((option) => (
                <QuizOption key={option.id} option={option} selected={answers[index]} disabled={pending} onSelect={(id) => {
                  setAnswers((items) => items.map((answer, i) => i === index ? id : answer))
                }} />
              ))}
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <button type="button" className={secondaryButtonClass} disabled={index === 0 || pending} onClick={() => setIndex(index - 1)}>Previous</button>
              {index < quiz.questions.length - 1 ? (
                <button type="button" className={buttonClass} onClick={() => setIndex(index + 1)}>Next question</button>
              ) : <button type="button" className={buttonClass} disabled={pending} onClick={submit}>{pending ? 'Submitting…' : 'Submit quiz'}</button>}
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
