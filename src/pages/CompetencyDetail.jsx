import { ChevronRight, Sparkles } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import PageHero from '../components/PageHero'
import SampleQuestions from '../components/SampleQuestions'
import { getCompetencyById } from '../data/competencies'
import { studyGuides, syllabus } from '../data/studyGuides'
import { aiQuizUrl, breadcrumbsFor } from '../seo/routes.js'
import NotFound from './NotFound'

export default function CompetencyDetail() {
  const { competencyId } = useParams()
  const competency = getCompetencyById(competencyId)
  const guide = studyGuides[competencyId]
  if (!competency || !guide) return <NotFound />
  const crumbs = breadcrumbsFor(competency)

  return (
    <>
      <PageHero
        title={`${competency.name} MCQs and Study Guide`}
        subtitle={`${competency.weightage}% weightage in the 2026 HEC reference · ${competency.topics.length} syllabus topics for focused study.`}
      >
        <Link
          to={aiQuizUrl(competency.id)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-ulm-purple px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-ulm-purple-dark transition"
        >
          <Sparkles className="h-4 w-4 text-ulm-gold" />
          <span>Configure AI Quiz</span>
        </Link>
        <Link
          to={`/practice/setup?competency=${competency.id}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-ulm-dark hover:bg-ulm-lavender/40 transition"
        >
          <span>Practice from Database</span>
        </Link>
      </PageHero>

      <div className="mx-auto max-w-6xl space-y-9 px-4 py-8 sm:px-6 sm:py-12">
        <nav aria-label="Breadcrumb" className="text-sm text-gray-600">
          <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {crumbs.map(({ name, path }, index) => (
              <li key={path} className="flex items-center gap-2">
                {index > 0 && <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />}
                {index === crumbs.length - 1
                  ? <span aria-current="page" className="font-semibold text-ulm-dark">{name}</span>
                  : <Link to={path} className="text-ulm-purple hover:underline">{name}</Link>}
              </li>
            ))}
          </ol>
        </nav>
        <section className="space-y-3 text-sm leading-relaxed text-gray-700 sm:text-base">
          <h2 className="text-xl font-bold text-ulm-dark">What to Study</h2>
          <p>{guide.focus}</p>
          <h3 className="font-semibold text-ulm-dark">Worked Example</h3>
          <p>{guide.example}</p>
        </section>
        <SampleQuestions questions={guide.questions} />

        <section>
          <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <h2 className="text-lg sm:text-xl font-bold text-ulm-dark">Topics in this Subject</h2>
            <span className="text-xs text-gray-500">
              Choose a topic to configure an AI practice quiz
            </span>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {competency.topics.map(topic => (
              <li key={topic.id}>
                <Link
                  to={aiQuizUrl(competency.id, topic.id)}
                  className="group flex items-center justify-between gap-3 rounded-xl border border-ulm-lavender bg-white p-3.5 sm:px-4 sm:py-3.5 hover:border-ulm-purple/40 hover:bg-ulm-lavender/25 transition shadow-2xs"
                >
                  <span className="text-xs sm:text-sm font-medium text-ulm-dark group-hover:text-ulm-purple break-words">
                    {topic.name}
                  </span>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-gray-400 transition-transform group-hover:translate-x-0.5 group-hover:text-ulm-purple"
                    aria-hidden
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-xl bg-ulm-lavender/40 p-4 text-sm leading-relaxed text-gray-700">
          <h2 className="font-semibold text-ulm-dark">Syllabus Reference</h2>
          <p className="mt-1">
            Topics and weightage follow the <a href={syllabus.url} className="font-semibold text-ulm-purple underline">{syllabus.edition}</a>.
            Source checked <time dateTime={syllabus.checkedOn}>2 December 2026</time>.
            For the next edition, see the <a href={syllabus.currentFramework} className="font-semibold text-ulm-purple underline">HEC NSCT 2027 framework</a>.
          </p>
        </section>
      </div>
    </>
  )
}
