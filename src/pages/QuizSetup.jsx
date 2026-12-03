import { Play } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import PageHero from '../components/PageHero'
import SampleQuestions from '../components/SampleQuestions'
import { competencies, getCompetencyById, getTopicByIds } from '../data/competencies'
import { studyGuides } from '../data/studyGuides'
import { useAuth } from '../context/AuthContext'
import { useQuiz } from '../context/QuizContext'

const DIFFICULTIES = ['Easy', 'Medium', 'Hard', 'Mixed']
const COUNTS = [10, 20]

export default function QuizSetup() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { isAuthenticated } = useAuth()
  const { settings, setSettings, resetQuizSession } = useQuiz()
  const [error, setError] = useState('')

  const competencyFromUrl = searchParams.get('competency')
  const topicFromUrl = searchParams.get('topic')

  useEffect(() => {
    if (settings.quizMode !== 'ai' || !COUNTS.includes(settings.questionCount)) {
      setSettings({
        quizMode: 'ai',
        questionCount: COUNTS.includes(settings.questionCount) ? settings.questionCount : COUNTS[0],
      })
    }
  }, [settings.quizMode, settings.questionCount, setSettings])

  useEffect(() => {
    if (competencyFromUrl && getCompetencyById(competencyFromUrl)) {
      const selection = getTopicByIds(competencyFromUrl, topicFromUrl)
      setSettings({ competencyId: competencyFromUrl, topicId: selection?.topic.id ?? '' })
    }
  }, [competencyFromUrl, topicFromUrl, setSettings])

  const selectedCompetency = useMemo(
    () => getCompetencyById(settings.competencyId),
    [settings.competencyId],
  )

  const topics = selectedCompetency?.topics ?? []

  const handleCompetencyChange = (e) => {
    setSettings({ competencyId: e.target.value, topicId: '' })
    setError('')
  }

  const handleTopicChange = (e) => {
    setSettings({ topicId: e.target.value })
    setError('')
  }

  const handleGenerate = (e) => {
    e.preventDefault()
    setError('')

    if (!settings.competencyId || !settings.topicId) {
      setError('Please select both a competency area and a topic from the official syllabus.')
      return
    }

    if (!getTopicByIds(settings.competencyId, settings.topicId)) {
      setError('Invalid topic selected. Choose a topic from the list.')
      return
    }

    if (!isAuthenticated) {
      navigate('/login', {
        state: {
          from: location.pathname + location.search,
          message: 'Please log in or sign up to generate your AI quiz.',
        },
      })
      return
    }

    resetQuizSession()
    navigate('/quiz/ai?fresh=1')
  }

  return (
    <>
      <PageHero
        title="Create an AI Quiz"
        subtitle="Choose a competency area, topic, question count, and difficulty to generate a fresh practice quiz."
      />

      <section className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <p className="mb-5 text-sm text-gray-700">Set up a quiz for one syllabus topic. Sign in or create a student account to generate questions and save your result.</p>
        <form
          onSubmit={handleGenerate}
          className="space-y-6 rounded-2xl border border-ulm-lavender bg-white p-5 sm:p-7 shadow-xs"
        >
          <div>
            <label htmlFor="competency" className="mb-1.5 block text-xs sm:text-sm font-semibold text-ulm-dark">
              Competency Area
            </label>
            <select
              id="competency"
              value={settings.competencyId}
              onChange={handleCompetencyChange}
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-xs sm:text-sm focus:border-ulm-purple focus:outline-none focus:ring-2 focus:ring-ulm-purple/20 bg-white"
              required
            >
              <option value="">Select competency area</option>
              {competencies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.weightage}%)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="topic" className="mb-1.5 block text-xs sm:text-sm font-semibold text-ulm-dark">
              Topic
            </label>
            <select
              id="topic"
              value={settings.topicId}
              onChange={handleTopicChange}
              disabled={!settings.competencyId}
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-xs sm:text-sm disabled:bg-gray-100 focus:border-ulm-purple focus:outline-none focus:ring-2 focus:ring-ulm-purple/20 bg-white"
              required
            >
              <option value="">
                {settings.competencyId ? 'Select topic' : 'Select a competency area first'}
              </option>
              {topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <span className="mb-2 block text-xs sm:text-sm font-semibold text-ulm-dark">
                Number of Questions
              </span>
              <div className="flex gap-2">
                {COUNTS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setSettings({ questionCount: n })}
                    className={`flex-1 rounded-lg border px-3 py-2.5 text-xs sm:text-sm font-semibold transition ${
                      settings.questionCount === n
                        ? 'border-ulm-purple bg-ulm-purple text-white shadow-xs'
                        : 'border-gray-300 bg-white text-ulm-dark hover:bg-ulm-lavender'
                    }`}
                  >
                    {n} Questions
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="difficulty" className="mb-1.5 block text-xs sm:text-sm font-semibold text-ulm-dark">
                Difficulty
              </label>
              <select
                id="difficulty"
                value={settings.difficulty}
                onChange={(e) => setSettings({ difficulty: e.target.value })}
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-xs sm:text-sm focus:border-ulm-purple focus:outline-none focus:ring-2 focus:ring-ulm-purple/20 bg-white"
              >
                {DIFFICULTIES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-700" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-ulm-purple px-6 py-3 text-sm font-semibold text-white shadow-xs hover:bg-ulm-purple-dark transition"
          >
            <Play className="h-4 w-4 shrink-0" aria-hidden />
            <span>Generate Quiz</span>
          </button>
        </form>

        <p className="mt-6 text-center text-xs sm:text-sm text-gray-500">
          Need to browse topics first?{' '}
          <Link to="/competencies" className="font-medium text-ulm-purple hover:underline">
            View competency areas
          </Link>
        </p>
      </section>
      <div className="mx-auto max-w-3xl px-4 pb-10 sm:px-6">
        <SampleQuestions title="Example Practice Question" questions={[studyGuides.databases.questions[0]]} />
      </div>
    </>
  )
}
