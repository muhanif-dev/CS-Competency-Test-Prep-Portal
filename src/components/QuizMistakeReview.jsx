import { ChevronDown, RotateCcw } from 'lucide-react'
import { getCompetencyById } from '../data/competencies.js'

function answerText(question, answerId) {
  const option = question.options.find(({ id }) => id === answerId)
  return option ? `${option.id}. ${option.text}` : answerId
}

export default function QuizMistakeReview({ questions, answers, quizMeta, onRetry }) {
  const mistakes = []
  const groups = new Map()

  questions.forEach((question, index) => {
    const selected = answers[question.id]
    if (selected === undefined) return

    const subject = question.competencyName?.trim()
      || getCompetencyById(question.competencyId)?.name
      || quizMeta?.competencyArea
      || 'Practice Quiz'
    const topic = question.topic?.trim() || quizMeta?.topic?.trim()
    const label = topic && topic !== subject ? `${subject} · ${topic}` : subject
    const group = groups.get(label) ?? { label, answered: 0, missed: 0 }
    group.answered += 1
    groups.set(label, group)

    if (selected !== question.correctAnswer) {
      group.missed += 1
      mistakes.push({ question, number: index + 1, selected, label })
    }
  })

  const weakTopics = [...groups.values()]
    .filter(({ missed }) => missed > 0)
    .sort((a, b) => b.missed - a.missed || a.label.localeCompare(b.label))

  return (
    <section aria-labelledby="mistake-review-title" className="space-y-4 border-t border-ulm-lavender pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="mistake-review-title" className="text-lg font-bold text-ulm-dark">Review Mistakes</h2>
        <button
          type="button"
          onClick={() => onRetry(mistakes.map(({ question }) => question))}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-ulm-purple px-4 text-sm font-semibold text-white hover:bg-ulm-purple-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ulm-purple"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Retry Wrong Answers
        </button>
      </div>

      <div className="rounded-xl bg-ulm-lavender/35 p-4">
        <h3 className="text-sm font-bold text-ulm-dark">Weak topics</h3>
        <ul className="mt-2 space-y-1.5">
          {weakTopics.map(({ label, answered, missed }) => (
            <li key={label} className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-sm">
              <span className="min-w-0 break-words text-gray-800">{label}</span>
              <span className="shrink-0 font-semibold text-ulm-purple">{missed} of {answered} wrong</span>
            </li>
          ))}
        </ul>
      </div>

      <ul className="space-y-2">
        {mistakes.map(({ question, number, selected, label }) => (
          <li key={question.id}>
            <details className="group rounded-xl border border-ulm-lavender">
              <summary className="flex cursor-pointer list-none items-start gap-3 rounded-xl p-3.5 text-sm focus-visible:outline-2 focus-visible:outline-ulm-purple [&::-webkit-details-marker]:hidden">
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-medium text-ulm-purple">Question {number} · {label}</span>
                  <span className="mt-1 block whitespace-pre-wrap break-words font-semibold text-ulm-dark">{question.question}</span>
                </span>
                <ChevronDown className="mt-0.5 h-4 w-4 shrink-0 text-ulm-purple group-open:rotate-180" aria-hidden="true" />
              </summary>
              <dl className="space-y-2 border-t border-ulm-lavender/70 p-3.5 text-sm">
                <div className="text-red-800">
                  <dt className="font-semibold">Your answer</dt>
                  <dd className="whitespace-pre-wrap break-words">{answerText(question, selected)}</dd>
                </div>
                <div className="text-emerald-800">
                  <dt className="font-semibold">Correct answer</dt>
                  <dd className="whitespace-pre-wrap break-words">{answerText(question, question.correctAnswer)}</dd>
                </div>
                <div className="text-gray-700">
                  <dt className="font-semibold text-ulm-dark">Explanation</dt>
                  <dd className="whitespace-pre-wrap break-words">{question.explanation?.trim() || 'No explanation is available for this question.'}</dd>
                </div>
              </dl>
            </details>
          </li>
        ))}
      </ul>
    </section>
  )
}
