import { Link } from 'react-router-dom'
import PageHero from '../components/PageHero'
import SampleQuestions from '../components/SampleQuestions'
import { competencies } from '../data/competencies'
import { studyGuides, syllabus } from '../data/studyGuides'
import { SUBJECTS_PATH } from '../seo/routes.js'

const practiceLengths = [
  { count: 20, description: 'Check your readiness across the subjects.' },
  { count: 50, description: 'Review a broader mix of topics.' },
  { count: 100, description: 'Practise a longer mixed question set.' },
]

export default function MockTest() {
  return (
    <>
      <PageHero title="CS Competency Mock Test" subtitle="Practise multiple-choice questions across all 10 Computer Science subjects and review the answers." />
      <div className="mx-auto max-w-4xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
        <section>
          <h2 className="text-xl font-bold text-ulm-dark">Choose Your Question Count</h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-700">
            The mock test draws from the subject question bank. Choose a length, sign in to start, then check your score and explanations.
            The mock is self-paced. Use the <Link to="/live-quiz" className="font-semibold text-ulm-purple underline">Live Quiz</Link> for timed practice.
          </p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-3">
            {practiceLengths.map(({ count, description }) => (
              <li key={count}>
                <Link to={`/practice/setup?competency=all&count=${count}`} className="block h-full rounded-xl border border-ulm-lavender p-4 hover:border-ulm-purple hover:bg-ulm-lavender/40">
                  <strong className="text-ulm-purple">{count} Questions</strong>
                  <p className="mt-1 text-sm text-gray-700">{description}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="text-xl font-bold text-ulm-dark">Subjects and Reference Weightages</h2>
          <p className="my-3 text-sm text-gray-700">
            These weightages come from the <a href={syllabus.url} className="font-semibold text-ulm-purple underline">{syllabus.edition}</a>.
            Choose a subject to see its topics and try some questions before starting the mock.
          </p>
          <ul className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            {competencies.map(({ id, name, weightage }) => (
              <li key={id} className="flex items-start justify-between gap-3 border-b border-ulm-lavender pb-2">
                <Link to={`${SUBJECTS_PATH}/${id}`} className="font-medium text-ulm-purple hover:underline">{name}</Link>
                <span className="shrink-0 text-gray-700">{weightage}%</span>
              </li>
            ))}
          </ul>
        </section>
        <SampleQuestions questions={[studyGuides['problem-solving-analytical-skills'].questions[0], studyGuides['computer-networks'].questions[0]]} />
      </div>
    </>
  )
}
