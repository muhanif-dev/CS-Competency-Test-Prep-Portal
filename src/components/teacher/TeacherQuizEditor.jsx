import { ChevronDown, Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { competencies, getCompetencyById } from '../../data/competencies'
import { teacherRequest } from '../../services/teacherService'
import PageControls from './PageControls'
import { buttonClass, errorClass, inputClass, labelClass, panelClass, secondaryButtonClass } from './teacherStyles'

const OPTION_IDS = ['A', 'B', 'C', 'D']
const QUESTION_COUNTS = [20, 30, 50, 100]
const QUESTION_TIMES = [30, 40, 60, 90, 120]
const questionPanelClass = `${panelClass} flex min-h-0 min-w-0 flex-col gap-4`
const questionListClass = 'min-h-0 flex-1 space-y-2 overflow-y-auto pr-1 focus-visible:outline-2 focus-visible:outline-ulm-purple'

function matchesBankQuestion(selected, bankQuestion) {
  if (selected.bankQuestionId && bankQuestion.bankQuestionId) {
    return selected.bankQuestionId === bankQuestion.bankQuestionId || bankQuestion.legacyBankQuestionIds?.includes(selected.bankQuestionId)
  }
  return selected.competencyId === bankQuestion.competencyId && selected.question.trim() === bankQuestion.question.trim()
}

function needsAnswerOrChoices(question) {
  return !question.correctAnswer || question.options.some((option) => !option.text.trim())
}

function bankTransferPath(button, counter) {
  if (!button || !counter || !window.matchMedia('(prefers-reduced-motion: no-preference)').matches ||
    !CSS.supports('offset-path', 'path("M 0 0 L 1 1")')) return null
  const from = button.getBoundingClientRect()
  const to = counter.getBoundingClientRect()
  if (from.bottom <= 0 || from.top >= window.innerHeight) return null

  const startX = from.left + from.width / 2
  const startY = from.top + from.height / 2
  const endX = to.left + to.width / 2
  const endY = Math.min(window.innerHeight - 14, Math.max(14, to.top + to.height / 2))
  const controlX = (startX + endX) / 2
  const controlY = Math.max(12, Math.min(startY, endY) - 72)
  return `path("M ${startX} ${startY} Q ${controlX} ${controlY} ${endX} ${endY}")`
}

function TeacherBank({ onAdd, selected, atLimit }) {
  const [subject, setSubject] = useState(competencies[0].id)
  const [input, setInput] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [bank, setBank] = useState(null)
  const [expandedQuestionId, setExpandedQuestionId] = useState(null)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const selection = JSON.stringify(selected.flatMap(({ bankQuestionId, competencyId, question }) => {
    if (bankQuestionId) return [{ bankQuestionId }]
    const prompt = question.trim()
    return competencyId === subject && prompt ? [{ question: prompt }] : []
  }))
  const availableQuestions = bank?.questions.filter((question) => !selected.some((item) => matchesBankQuestion(item, question))) ?? []
  const changingPage = bank != null && bank.page !== page
  const refilling = bank?.selection !== selection

  useEffect(() => {
    const controller = new AbortController()
    teacherRequest('/bank', {
      method: 'POST', data: { subject, search, page, selected: JSON.parse(selection) }, signal: controller.signal,
    })
      .then((data) => {
        if (controller.signal.aborted) return
        setBank({ ...data, selection })
        setPage(data.page)
        setError('')
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message)
      })
    return () => controller.abort()
  }, [subject, search, page, retry, selection])

  function changeSubject(event) {
    setBank(null)
    setError('')
    setSubject(event.target.value)
    setPage(1)
  }

  function searchBank() {
    setBank(null)
    setError('')
    setSearch(input.trim())
    setPage(1)
    setRetry((value) => value + 1)
  }

  return (
    <section className={questionPanelClass} aria-label="Question bank">
      <h2 className="text-lg font-bold text-ulm-dark">Question Bank</h2>
      <label className={labelClass}>
        Bank subject
        <select value={subject} onChange={changeSubject} className={inputClass}>
          {competencies.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      <div className="flex items-end gap-2">
        <label className={`${labelClass} min-w-0 flex-1`}>
          Search questions
          <input value={input} maxLength={100} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => {
            if (e.key !== 'Enter') return
            e.preventDefault()
            searchBank()
          }} className={inputClass} />
        </label>
        <button type="button" onClick={searchBank} className={secondaryButtonClass}>Search</button>
      </div>
      {error ? (
        <div role="alert" className={errorClass}>
          {error} <button type="button" onClick={searchBank} className="font-semibold underline">Retry</button>
        </div>
      ) : !bank ? <p role="status" className="text-sm text-gray-600">Loading questions…</p> : (
        <>
          {changingPage || (refilling && availableQuestions.length === 0) ? (
            <p role="status" className="text-sm text-gray-600">Loading questions…</p>
          ) : availableQuestions.length === 0 ? (
            <p className="text-sm text-gray-600">{bank.hasMatches ? 'All matching questions are already in your quiz.' : 'No matching questions.'}</p>
          ) : (
            <ul className={questionListClass} tabIndex={0} aria-label="Available questions">
              {availableQuestions.map((question) => {
                const isExpanded = expandedQuestionId === question.id
                const detailsId = `bank-question-details-${question.id}`
                return (
                  <li key={question.id} className="rounded-xl border border-ulm-lavender p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="whitespace-pre-wrap break-words text-sm font-medium text-ulm-dark">{question.question}</p>
                        {question.topic && <p className="mt-1 text-xs text-gray-600">{question.topic}</p>}
                      </div>
                      <div className="flex shrink-0 items-stretch gap-2">
                        <button type="button" className={`${secondaryButtonClass} quiz-option-press motion-reduce:transition-none`} disabled={atLimit}
                          onClick={(event) => onAdd(question, event.currentTarget)} aria-label={`Add bank question ${question.question}`}>
                          Add
                        </button>
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          aria-controls={detailsId}
                          aria-label={`${isExpanded ? 'Hide' : 'Show'} details for ${question.question}`}
                          className="group inline-flex w-10 items-center justify-center rounded-lg border border-ulm-purple/25 text-ulm-purple transition hover:bg-ulm-lavender/50 focus-visible:outline-2 focus-visible:outline-ulm-purple"
                          onClick={() => setExpandedQuestionId(isExpanded ? null : question.id)}
                        >
                          <ChevronDown className="h-4 w-4 transition-transform motion-reduce:transition-none group-aria-expanded:rotate-180" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    <div id={detailsId} hidden={!isExpanded}>
                      {isExpanded && (
                        <dl className="quiz-question-enter mt-3 space-y-2 border-t border-ulm-lavender pt-3 text-sm text-gray-700">
                          <div>
                            <dt className="font-semibold text-ulm-dark">Subject</dt>
                            <dd>{getCompetencyById(question.competencyId)?.name}</dd>
                          </div>
                          <div>
                            <dt className="font-semibold text-ulm-dark">Options</dt>
                            <dd>
                              <ul className="space-y-1">
                                {question.options.map(({ id, text }) => (
                                  <li key={id} className="whitespace-pre-wrap break-words"><span className="font-semibold">{id}.</span> {text || 'Missing choice'}</li>
                                ))}
                              </ul>
                            </dd>
                          </div>
                          <div>
                            <dt className="font-semibold text-ulm-dark">Correct answer</dt>
                            <dd>{question.correctAnswer || 'Set the correct answer after adding this question.'}</dd>
                          </div>
                          {question.explanation && (
                            <div>
                              <dt className="font-semibold text-ulm-dark">Explanation</dt>
                              <dd className="whitespace-pre-wrap break-words">{question.explanation}</dd>
                            </div>
                          )}
                        </dl>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
          {bank.totalPages > 1 && (
            <div className="mt-auto shrink-0">
              <PageControls page={bank.page} totalPages={bank.totalPages} onChange={setPage} disabled={changingPage} />
            </div>
          )}
        </>
      )}
    </section>
  )
}

function QuestionFields({ question, onChange }) {
  return (
    <div className="quiz-question-enter grid gap-3 border-t border-ulm-lavender p-4 sm:grid-cols-2">
      <label className={labelClass}>
        Subject
        <select className={inputClass} value={question.competencyId} onChange={(e) => onChange({ competencyId: e.target.value })}>
          {competencies.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      <label className={labelClass}>
        Correct answer
        <select className={inputClass} value={question.correctAnswer ?? ''} onChange={(e) => onChange({ correctAnswer: e.target.value })}>
          <option value="">Select an answer</option>
          {OPTION_IDS.map((id) => <option key={id} value={id}>{id}</option>)}
        </select>
      </label>
      <label className={`${labelClass} sm:col-span-2`}>
        Question
        <textarea className={inputClass} rows={3} maxLength={5000} value={question.question} onChange={(e) => onChange({ question: e.target.value })} />
      </label>
      {question.options.map(({ id, text }) => (
        <label key={id} className={labelClass}>
          Option {id}
          <input className={inputClass} maxLength={1000} value={text} onChange={(e) => onChange({
            options: question.options.map((option) => option.id === id ? { id, text: e.target.value } : option),
          })} />
        </label>
      ))}
      <label className={`${labelClass} sm:col-span-2`}>
        Explanation (optional)
        <textarea className={inputClass} rows={2} maxLength={2500} value={question.explanation} onChange={(e) => onChange({ explanation: e.target.value })} />
      </label>
    </div>
  )
}

export default function TeacherQuizEditor({ quiz, onSaved, onBack }) {
  const [title, setTitle] = useState(quiz?.title || '')
  const [description, setDescription] = useState(quiz?.description || '')
  const [questionCount, setQuestionCount] = useState(quiz ? quiz.questionCount : QUESTION_COUNTS[0])
  const [timerEnabled, setTimerEnabled] = useState(quiz?.secondsPerQuestion != null)
  const [secondsPerQuestion, setSecondsPerQuestion] = useState(quiz?.secondsPerQuestion ?? 60)
  const [questions, setQuestions] = useState(() => (quiz?.questions || []).map((question, index) => ({
    ...question, explanation: question.explanation || '', localId: index,
  })))
  const nextId = useRef(questions.length)
  const selectedCount = useRef(null)
  const [addition, setAddition] = useState(null)
  const [expanded, setExpanded] = useState(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const limit = questionCount ?? QUESTION_COUNTS.at(-1)
  const atLimit = questions.length >= limit
  const remaining = questionCount ? questionCount - questions.length : 0
  const latestAddition = questions.some((item) => item.localId === addition?.localId) ? addition : null

  function addQuestion(question, addButton) {
    if (atLimit) return
    const localId = nextId.current++
    const path = bankTransferPath(addButton, selectedCount.current)
    setQuestions((items) => {
      if (items.length >= limit || (question.id && items.some((item) => matchesBankQuestion(item, question)))) return items
      return [...items, { ...question, explanation: question.explanation || '', localId }]
    })
    setAddition({ localId, path })
    if (needsAnswerOrChoices(question)) setExpanded(localId)
  }

  function addCustomQuestion() {
    addQuestion({
      question: '', competencyId: competencies[0].id, correctAnswer: '',
      options: OPTION_IDS.map((id) => ({ id, text: '' })),
    })
  }

  async function save(event) {
    event.preventDefault()
    const publishing = event.nativeEvent.submitter?.value === 'publish'
    if (publishing && !window.confirm('Publish this quiz? Its questions will be locked once students can join.')) return
    const draft = {
      title, description, questionCount, secondsPerQuestion: timerEnabled ? secondsPerQuestion : null,
      questions: questions.map(({ competencyId, question, options, correctAnswer, explanation, bankQuestionId }) => ({
        competencyId, question, options, correctAnswer, explanation, bankQuestionId,
      })),
    }
    setPending(true)
    setError('')
    try {
      const path = quiz?._id ? `/quizzes/${quiz._id}` : '/quizzes'
      const { quiz: saved } = await teacherRequest(publishing ? `${path}/publish` : path, {
        method: quiz?._id && !publishing ? 'PUT' : 'POST', data: draft,
      })
      onSaved(saved)
    } catch (err) {
      setError(err.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={save} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-ulm-dark">{quiz ? 'Edit Draft' : 'Create Quiz'}</h2>
        <button type="button" disabled={pending} onClick={onBack} className={secondaryButtonClass}>Back to quizzes</button>
      </div>
      <fieldset disabled={pending} className="space-y-5">
        <div className={`${panelClass} grid gap-4 sm:grid-cols-[minmax(0,1fr)_12rem]`}>
          <label className={labelClass}>
            Quiz title
            <input value={title} onChange={(e) => setTitle(e.target.value)} minLength={2} maxLength={120} required className={inputClass} />
          </label>
          <label className={labelClass}>
            Total questions
            <select className={inputClass} value={questionCount ?? ''} onChange={(event) => setQuestionCount(Number(event.target.value))}>
              {questionCount == null && <option value="" disabled>Select a total</option>}
              {QUESTION_COUNTS.map((count) => <option key={count} value={count} disabled={count < questions.length}>{count}</option>)}
            </select>
          </label>
          <label className={`${labelClass} sm:col-span-2`}>
            Description (optional)
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} maxLength={600} className={inputClass} />
          </label>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 sm:col-span-2">
            <label className="flex min-h-10 items-center gap-2 text-sm font-semibold text-ulm-dark">
              <input type="checkbox" checked={timerEnabled} onChange={(event) => setTimerEnabled(event.target.checked)}
                className="h-4 w-4 accent-ulm-purple focus-visible:outline-ulm-purple" />
              Enable question timer
            </label>
            {timerEnabled && (
              <label className={labelClass}>
                Time per question
                <select className={inputClass} value={secondsPerQuestion} onChange={(event) => setSecondsPerQuestion(Number(event.target.value))}>
                  {QUESTION_TIMES.map((seconds) => <option key={seconds} value={seconds}>{seconds} seconds</option>)}
                </select>
              </label>
            )}
          </div>
        </div>
        <div className="grid auto-rows-[clamp(26rem,72dvh,40rem)] grid-cols-1 gap-5 lg:grid-cols-2">
          <TeacherBank onAdd={addQuestion} selected={questions} atLimit={atLimit} />
          <section className={questionPanelClass} aria-label="Selected questions">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-ulm-dark">
                Selected Questions{' '}
                <span ref={selectedCount} key={latestAddition?.localId ?? 'count'}
                  className={`inline-block rounded-sm text-sm font-medium tabular-nums text-gray-600 ${latestAddition ? 'quiz-count-accent' : ''}`}>
                  {questions.length}/{limit}
                </span>
              </h2>
              <button type="button" className={secondaryButtonClass} disabled={atLimit} onClick={addCustomQuestion}>Add custom question</button>
            </div>
            {questions.length === 0 && <p className="text-sm text-gray-600">Add a bank question or write your own.</p>}
            <div className="min-h-5 shrink-0">
              {remaining > 0 && <p className="text-sm text-gray-600">Add {remaining} more {remaining === 1 ? 'question' : 'questions'} to publish.</p>}
            </div>
            <ol className={questionListClass}
              tabIndex={questions.length > 0 ? 0 : undefined} aria-label="Selected question list">
              {questions.map((question, index) => {
                const isExpanded = expanded === question.localId
                const detailsId = `selected-question-details-${question.localId}`
                const toggleDetails = () => setExpanded((current) => current === question.localId ? null : question.localId)

                return (
                  <li key={question.localId} className={`rounded-xl border border-ulm-lavender ${latestAddition?.localId === question.localId ? 'quiz-added-question' : ''}`}>
                    <div className="flex items-center gap-2 p-3">
                      <button type="button" className="min-w-0 flex-1 truncate rounded-lg text-left text-sm font-semibold text-ulm-dark hover:text-ulm-purple focus-visible:outline-2 focus-visible:outline-ulm-purple"
                        aria-expanded={isExpanded} aria-controls={detailsId} onClick={toggleDetails}>
                        {index + 1}. {question.question || 'New custom question'}
                        {needsAnswerOrChoices(question) && <span className="ml-2 text-xs text-amber-700">Needs review</span>}
                      </button>
                      <div className="flex shrink-0 items-center gap-2">
                        <button type="button" aria-label={`Remove question ${index + 1}`} className="rounded px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                          onClick={() => setQuestions((items) => items.filter((item) => item.localId !== question.localId))}>
                          Remove
                        </button>
                        <button type="button" aria-label={`${isExpanded ? 'Hide' : 'Show'} details for question ${index + 1}`}
                          aria-expanded={isExpanded} aria-controls={detailsId} onClick={toggleDetails}
                          className="group inline-flex h-10 w-10 items-center justify-center rounded-lg border border-ulm-purple/25 text-ulm-purple transition hover:bg-ulm-lavender/50 focus-visible:outline-2 focus-visible:outline-ulm-purple">
                          <ChevronDown className="h-4 w-4 transition-transform motion-reduce:transition-none group-aria-expanded:rotate-180" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    <div id={detailsId} hidden={!isExpanded}>
                      {isExpanded && <QuestionFields question={question} onChange={(updates) => {
                        setQuestions((items) => items.map((item) => item.localId === question.localId ? { ...item, ...updates } : item))
                      }} />}
                    </div>
                  </li>
                )
              })}
            </ol>
          </section>
        </div>
        {error && <p role="alert" className={errorClass}>{error}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <button type="submit" value="save" className={quiz ? secondaryButtonClass : buttonClass}>{pending ? 'Saving…' : 'Save draft'}</button>
          {quiz && <button type="submit" value="publish" className={buttonClass} disabled={questions.length === 0 || remaining !== 0}>Publish quiz</button>}
        </div>
      </fieldset>
      {latestAddition?.path && createPortal(
        <span key={latestAddition.localId} aria-hidden="true" style={{ offsetPath: latestAddition.path }}
          className="quiz-bank-transfer pointer-events-none fixed top-0 left-0 z-50 h-6 w-6 place-items-center rounded-full bg-ulm-purple text-white shadow-md"
          onAnimationEnd={() => setAddition((current) => current?.localId === latestAddition.localId ? { ...current, path: null } : current)}>
          <Plus className="h-4 w-4" />
        </span>,
        document.body,
      )}
    </form>
  )
}
