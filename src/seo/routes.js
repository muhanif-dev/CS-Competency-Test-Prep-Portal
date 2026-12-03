import { competencies } from '../data/competencies.js'

export const SITE_NAME = 'TestPrepHub'
export const SITE_ORIGIN = 'https://testprephub.online'
export const SUBJECTS_PATH = '/competencies'
export const MOCK_PATH = '/mock-test'

function page(title, description, indexable = true) {
  return { title: `${title} | ${SITE_NAME}`, description, indexable }
}

export const publicPages = {
  '/': page('CS Competency Test Prep, MCQs & Mock Tests', 'Prepare for your Computer Science competency test with sample MCQs and explanations across 10 subjects, database practice, AI quizzes and full mock tests.'),
  [SUBJECTS_PATH]: page('Computer Science Competency Subjects', 'Browse all 10 Computer Science competency areas. See syllabus topics, subject weightages and sample MCQs with explanations.'),
  [MOCK_PATH]: page('CS Competency Mock Test', 'Prepare with a mixed Computer Science mock test. See the subject breakdown, try sample MCQs and choose a 20, 50 or 100 question practice run.'),
  '/quiz/setup': page('AI Quiz Generator for Computer Science', 'Set up a Computer Science AI practice quiz by topic, difficulty and question count. See a sample question and sign in to generate your quiz.'),
  '/live-quiz': page('Live Computer Science Competency Quiz', 'See how the TestPrepHub live Computer Science quiz works, including participation details, the 30-second question timer and result announcements.'),
  '/about': page('About the CS Competency Test Prep Portal', 'Learn about TestPrepHub, the team behind the platform and how its subject practice, AI quizzes and full mock tests help computing students prepare.'),
  '/projects': page('CodeMinds Team Projects & Contributors', 'Explore the CodeMinds team portfolio, including TestPrepHub, the University Canteen Marketplace and Blood Bank Connect.'),
  '/teacher/request': page('Apply for CS Teacher Access', 'Eligible Computer Science faculty can request verified teacher access to build quizzes from the question bank, configure timing and share quizzes with students.'),
  ...Object.fromEntries(competencies.map(subject => [
    `${SUBJECTS_PATH}/${subject.id}`,
    page(`${subject.name} MCQs with Answers`, `Prepare for the CS competency test with ${subject.name} sample MCQs, answer explanations, syllabus topics and focused practice.`),
  ])),
}

export const appPages = {
  '/practice/setup': page('Set Up CS Practice', 'Choose a subject and question count for a database practice quiz or full mock test.', false),
  '/leaderboard': page('Student Leaderboard', 'View student rankings for database practice, AI and live quizzes.', false),
  '/login': page('Student Login', 'Sign in to start a quiz and track your practice progress.', false),
  '/register': page('Student Registration', 'Create a student account for Computer Science practice.', false),
  '/dashboard': page('Student Dashboard', 'View your quiz history and progress.', false),
  '/admin': page('Portal Administration', 'Sign in to administer the TestPrepHub portal.', false),
  '/admin/live-quiz': page('Live Quiz Administration', 'Manage TestPrepHub live quiz attempts.', false),
  '/teacher': page('Teacher Portal', 'Sign in to the TestPrepHub teacher portal.', false),
  '/teacher/login': page('Teacher Login', 'Sign in with your approved teacher account.', false),
  '/teacher/dashboard': page('Teacher Dashboard', 'Build and manage your Computer Science quizzes.', false),
  '/teacher-quiz': page('Teacher Quiz Access', 'Open a Computer Science quiz shared by your teacher.', false),
  '/quiz/ai': page('AI Quiz Session', 'Take your generated AI practice quiz.', false),
  '/quiz/db': page('Database Quiz Session', 'Take your selected database practice quiz.', false),
  '/quiz': page('Quiz Session', 'Open your current practice quiz.', false),
  '/result': page('Quiz Result', 'Review your personal quiz score and answers.', false),
}

export const NOT_FOUND = page('Page Not Found', 'Find Computer Science practice materials and quizzes on TestPrepHub.', false)

export const teacherQuizPath = /^\/teacher-quiz\/[^/]+\/?$/i

export function getSeo(pathname) {
  const path = pathname.replace(/\/+$/, '').toLowerCase() || '/'
  if (Object.hasOwn(publicPages, path)) return { ...publicPages[path], path }
  if (Object.hasOwn(appPages, path)) return appPages[path]
  if (teacherQuizPath.test(pathname)) return appPages['/teacher-quiz']
  return NOT_FOUND
}

export function breadcrumbsFor(subject) {
  return [
    { name: 'Home', path: '/' },
    { name: 'Subjects', path: SUBJECTS_PATH },
    { name: subject.name, path: `${SUBJECTS_PATH}/${subject.id}` },
  ]
}

export function aiQuizUrl(subjectId, topicId) {
  const query = new URLSearchParams({ competency: subjectId })
  if (topicId) query.set('topic', topicId)
  return `/quiz/setup?${query}`
}
