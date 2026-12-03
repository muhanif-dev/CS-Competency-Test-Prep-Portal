import { ChartColumn, Target, Trophy } from 'lucide-react'

const cards = [
  { key: 'best', label: 'Best Score', icon: Trophy, tone: 'border-emerald-200 bg-emerald-50 text-emerald-800' },
  { key: 'closestToAverage', label: 'Closest to Average', icon: ChartColumn, tone: 'border-ulm-lavender bg-ulm-lavender/40 text-ulm-purple' },
  { key: 'lowest', label: 'Lowest Score', icon: Target, tone: 'border-amber-200 bg-amber-50 text-amber-900' },
]

export default function TeacherQuizHighlights({ summary }) {
  return (
    <section aria-label="Performance highlights" className="space-y-3">
      <p className="text-sm text-gray-700">
        <span className="font-semibold text-ulm-dark">Class average {summary.averagePercentage}%</span>
        {' · '}{summary.studentCount} {summary.studentCount === 1 ? 'student' : 'students'}
      </p>
      {summary.totalStudentCount > summary.studentCount && (
        <p className="text-sm text-gray-700">
          Showing the latest {summary.studentCount} of {summary.totalStudentCount} submissions. Highlights use these results.
        </p>
      )}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))] gap-3">
        {cards.filter(({ key }) => summary[key]?.length > 0).map(({ key, label, icon: Icon, tone }) => {
          const students = summary[key]
          return (
            <article key={key} className={`min-w-0 rounded-xl border p-4 ${tone}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-semibold">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {label}
                </h3>
                {students.length > 1 && <span className="text-xs font-semibold">{students.length} students</span>}
              </div>
              <ul aria-label={`${label} students`} tabIndex={students.length > 3 ? 0 : undefined}
                className="mt-3 max-h-64 divide-y divide-current/15 overflow-y-auto overscroll-contain pr-1 focus-visible:outline-2 focus-visible:outline-ulm-purple">
                {students.map(result => (
                  <li key={result.id} className="py-3 first:pt-0 last:pb-0">
                    <p className="break-words font-semibold text-ulm-dark">{result.studentName}</p>
                    {result.institution && <p className="break-words text-xs text-gray-700">{result.institution}</p>}
                    <p className="mt-1 text-lg font-bold tabular-nums">
                      {result.percentage}% <span className="text-sm font-medium text-gray-700">({result.correct}/{result.total})</span>
                    </p>
                  </li>
                ))}
              </ul>
            </article>
          )
        })}
      </div>
    </section>
  )
}
