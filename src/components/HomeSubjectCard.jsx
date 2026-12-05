import { ArrowRight, ArrowUpRight, BookOpen, BrainCircuit, CodeXml, Cpu, Database, Lightbulb, ListTree, Network, PanelTop, ShieldCheck, Sparkles, Workflow } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { studyGuides } from '../data/studyGuides.js'
import { aiQuizUrl, SUBJECTS_PATH } from '../seo/routes.js'
import BubbleFloat from './BubbleFloat'

const subjectIcons = {
  'computer-networks': Network,
  'programming-cpp-java-python': CodeXml,
  'data-structures-algorithms': ListTree,
  'operating-systems': Cpu,
  'software-engineering': Workflow,
  'web-development': PanelTop,
  'ai-machine-learning-data-analytics': BrainCircuit,
  'cyber-security': ShieldCheck,
  databases: Database,
  'problem-solving-analytical-skills': Lightbulb,
}

const focusClass = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ulm-purple'
const actionClass = `bubble-float-trigger ${focusClass}`

function SubjectSampleQuestion({ question }) {
  const [selectedAnswer, setSelectedAnswer] = useState(null)
  const isCorrect = selectedAnswer === question.answer

  return (
    <fieldset className="min-w-0 rounded-xl border border-ulm-lavender bg-ulm-lavender/25 p-4">
      <legend className="sr-only">Sample practice question</legend>
      <p className="text-xs font-semibold text-ulm-purple">Try a sample</p>
      <p className="mt-1.5 text-sm font-semibold leading-relaxed text-ulm-dark">{question.prompt}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {question.options.map((option, index) => {
          const isSelected = index === selectedAnswer
          const tone = isSelected
            ? isCorrect
              ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
              : 'border-rose-400 bg-rose-50 text-rose-800'
            : 'border-ulm-lavender bg-white text-ulm-purple hover:border-ulm-purple'

          return (
            <button
              key={option}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelectedAnswer(index)}
              className={`min-h-10 cursor-pointer rounded-lg border px-2 py-1.5 text-sm font-semibold ${tone} ${actionClass}`}
            >
              <BubbleFloat />
              {option}
            </button>
          )
        })}
      </div>
      <p role="status" className="mt-3 text-xs leading-relaxed text-gray-700 empty:mt-0">
        {selectedAnswer !== null && (isCorrect ? `Correct. ${question.explanation}` : 'Try again. Choose another answer.')}
      </p>
    </fieldset>
  )
}

export default function HomeSubjectCard({ competency }) {
  const { id, name, weightage, topics } = competency
  const Icon = subjectIcons[id] ?? BookOpen
  const featured = id === 'problem-solving-analytical-skills'

  return (
    <article className={`flex min-w-0 flex-col rounded-2xl border border-ulm-lavender bg-white shadow-xs [--bubble-origin-y:44%] ${featured ? 'col-span-full' : ''}`}>
      <div className="flex items-start gap-3 rounded-t-[15px] border-b border-ulm-lavender bg-linear-to-r from-ulm-lavender/75 to-ulm-lavender/25 p-4 sm:p-5">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-ulm-purple shadow-xs ring-1 ring-ulm-purple/10">
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 space-y-1">
          <h3 className="text-lg font-bold leading-snug break-words">
            <Link to={`${SUBJECTS_PATH}/${id}`} className={`rounded-sm hover:underline ${focusClass}`}>
              {name}
            </Link>
          </h3>
          <p className="text-xs font-medium text-gray-600">{weightage}% weight · {topics.length} topics</p>
        </div>
      </div>

      <div className={`grid flex-1 gap-5 p-4 sm:p-5 ${featured ? 'md:grid-cols-2' : ''}`}>
        <div className="flex min-w-0 flex-col gap-4">
          <div>
            <p className="mb-2 text-xs font-semibold text-ulm-dark">Start with a topic</p>
            <ul className="flex flex-wrap gap-1.5">
              {topics.slice(0, 3).map((topic) => (
                <li key={topic.id} className="max-w-full">
                  <Link
                    to={aiQuizUrl(id, topic.id)}
                    className={`inline-flex min-h-9 max-w-full items-center gap-1 rounded-full border border-ulm-purple/15 bg-white px-2.5 py-1 text-xs font-medium text-ulm-purple hover:border-ulm-purple ${actionClass}`}
                  >
                    <BubbleFloat />
                    <span className="min-w-0 break-words">{topic.name}</span>
                    <ArrowUpRight className="size-3 shrink-0" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-auto grid grid-cols-2 gap-2">
            <Link
              to={`/practice/setup?competency=${id}`}
              aria-label={`Practice ${name}`}
              className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-ulm-purple px-3 py-2 text-sm font-semibold text-white hover:bg-ulm-purple-dark ${actionClass}`}
            >
              <BubbleFloat />
              Practice <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </Link>
            <Link
              to={aiQuizUrl(id)}
              aria-label={`AI Quiz for ${name}`}
              className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-ulm-purple/25 px-3 py-2 text-sm font-semibold text-ulm-purple hover:bg-ulm-lavender/50 ${actionClass}`}
            >
              <BubbleFloat />
              <Sparkles className="size-4 shrink-0" aria-hidden="true" /> AI Quiz
            </Link>
          </div>
        </div>
        {featured && <SubjectSampleQuestion question={studyGuides[id].questions[0]} />}
      </div>
    </article>
  )
}
