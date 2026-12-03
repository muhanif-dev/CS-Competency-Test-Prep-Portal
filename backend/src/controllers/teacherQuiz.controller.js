import { randomBytes } from 'node:crypto'
import mongoose from 'mongoose'
import Student from '../models/Student.js'
import TeacherQuiz from '../models/TeacherQuiz.js'
import TeacherQuizAttempt from '../models/TeacherQuizAttempt.js'
import { SUBJECT_MAP } from '../utils/questionPool.js'
import { getTeacherBankQuestions, legacyBankQuestionId } from '../utils/teacherQuestionBank.js'

const ANSWER_IDS = ['A', 'B', 'C', 'D']
const QUESTION_COUNTS = [20, 30, 50, 100]
const QUESTION_TIMES = [30, 40, 60, 90, 120]
const MAX_VISIBLE_RESULTS = 100
const CHOOSE_TOTAL = 'Choose 20, 30, 50, or 100 total questions.'
const QUIZ_LIST_FIELDS = 'title description status joinCode updatedAt publishedAt'
const VISIBLE_QUIZZES = { status: { $ne: 'removed' } }

function readPage(value) {
  const page = Number(value)
  return Number.isSafeInteger(page) ? Math.min(10000, Math.max(1, page)) : 1
}

function text(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function isBankQuestionId(value) {
  return typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)
}

function readQuiz(data, publishing) {
  const title = text(data?.title)
  const description = text(data?.description)
  const questionCount = data?.questionCount
  const secondsPerQuestion = data?.secondsPerQuestion
  const items = data?.questions
  if (title.length < 2 || title.length > 120 || description.length > 600) {
    return { error: 'Use a quiz title of 2–120 characters and a description of up to 600 characters.' }
  }
  if (questionCount !== undefined && !QUESTION_COUNTS.includes(questionCount)) {
    return { error: CHOOSE_TOTAL }
  }
  if (secondsPerQuestion != null && !QUESTION_TIMES.includes(secondsPerQuestion)) {
    return { error: 'Turn the timer off or choose 30, 40, 60, 90, or 120 seconds per question.' }
  }
  const limit = questionCount ?? QUESTION_COUNTS.at(-1)
  if (!Array.isArray(items) || items.length > limit || (publishing && items.length < (questionCount ?? 1))) {
    const publishError = questionCount ? `Publish a quiz with exactly ${questionCount} questions.` : 'Publish a quiz with 1–100 questions.'
    return { error: publishing ? publishError : `A draft can contain up to ${limit} questions.` }
  }

  const questions = []
  for (const [index, item] of items.entries()) {
    const { competencyId, correctAnswer: answer } = item || {}
    const correctAnswer = answer === '' ? undefined : answer
    const question = text(item?.question)
    const explanation = text(item?.explanation)
    const bankQuestionId = isBankQuestionId(item?.bankQuestionId) ? item.bankQuestionId : undefined
    const reviewLater = !publishing && Boolean(bankQuestionId)
    if (typeof competencyId !== 'string' || !Object.hasOwn(SUBJECT_MAP, competencyId) ||
        question.length === 0 || question.length > 5000 || explanation.length > 2500 ||
        !Array.isArray(item.options) || item.options.length !== 4) {
      return { error: `Question ${index + 1} needs a subject, a prompt and four choices.` }
    }
    if (!ANSWER_IDS.includes(correctAnswer) && !(reviewLater && correctAnswer === undefined)) {
      return { error: `Choose the correct answer for question ${index + 1}.` }
    }

    const options = ANSWER_IDS.map((id) => ({ id, text: text(item.options.find((option) => option?.id === id)?.text) }))
    if (options.some((option) => option.text.length > 1000 || (!option.text && !reviewLater))) {
      return { error: `Question ${index + 1} needs four choices of up to 1000 characters each.` }
    }
    questions.push({ competencyId, question, options, correctAnswer, explanation, bankQuestionId })
  }
  const quiz = { title, description, questions }
  if (questionCount !== undefined) quiz.questionCount = questionCount
  if (secondsPerQuestion !== undefined) quiz.secondsPerQuestion = secondsPerQuestion
  return { quiz }
}

function teacherQuizFilter(req, { includeRemoved = false } = {}) {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) return null
  const filter = { _id: req.params.id, teacherId: req.teacher._id }
  return includeRemoved ? filter : { ...filter, ...VISIBLE_QUIZZES }
}

function notFound(res) {
  return res.status(404).json({ error: 'Quiz not found.' })
}

export async function getTeacherBank(req, res) {
  const filters = req.method === 'POST' ? req.body ?? {} : req.query
  const { subject, selected = [] } = filters
  if (typeof subject !== 'string' || !Object.hasOwn(SUBJECT_MAP, subject)) {
    return res.status(400).json({ error: 'Choose a valid subject.' })
  }
  if (!Array.isArray(selected) || selected.length > QUESTION_COUNTS.at(-1)) {
    return res.status(400).json({ error: 'Select up to 100 questions.' })
  }

  const excludedIds = new Set()
  for (const item of selected) {
    if (isBankQuestionId(item?.bankQuestionId)) {
      excludedIds.add(item.bankQuestionId)
    } else {
      const prompt = text(item?.question)
      if (prompt && prompt.length <= 5000) excludedIds.add(legacyBankQuestionId(subject, prompt))
    }
  }
  const search = text(filters.search).slice(0, 100).toLowerCase()
  const bank = await getTeacherBankQuestions(subject)
  const matches = search
    ? bank.filter((item) => item.question.toLowerCase().includes(search) || item.topic?.toLowerCase().includes(search))
    : bank
  const available = matches.filter((item) => !excludedIds.has(item.bankQuestionId) &&
    !item.legacyBankQuestionIds.some((id) => excludedIds.has(id)))
  const pageSize = 20
  const totalPages = Math.max(1, Math.ceil(available.length / pageSize))
  const page = Math.min(readPage(filters.page), totalPages)
  return res.json({
    questions: available.slice((page - 1) * pageSize, page * pageSize),
    page,
    totalPages,
    hasMatches: matches.length > 0,
  })
}

export async function listTeacherQuizzes(req, res) {
  const pageSize = 20
  const filter = { teacherId: req.teacher._id, ...VISIBLE_QUIZZES }
  const total = await TeacherQuiz.countDocuments(filter)
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const page = Math.min(readPage(req.query.page), totalPages)
  const quizzes = await TeacherQuiz.find(filter).select(QUIZ_LIST_FIELDS).sort({ updatedAt: -1, _id: -1 })
    .skip((page - 1) * pageSize).limit(pageSize).lean()
  return res.json({ quizzes, page, totalPages })
}

export async function createTeacherQuiz(req, res) {
  const parsed = readQuiz(req.body, false)
  if (parsed.error) return res.status(400).json({ error: parsed.error })

  const quiz = await TeacherQuiz.create({ ...parsed.quiz, teacherId: req.teacher._id })
  return res.status(201).json({ quiz })
}

export async function getTeacherQuiz(req, res) {
  const filter = teacherQuizFilter(req)
  const quiz = filter && await TeacherQuiz.findOne(filter).lean()
  return quiz ? res.json({ quiz }) : notFound(res)
}

export async function removeTeacherQuiz(req, res) {
  const filter = teacherQuizFilter(req, { includeRemoved: true })
  if (!filter) return notFound(res)
  const { matchedCount } = await TeacherQuiz.updateOne(filter, { $set: { status: 'removed' } })
  if (!matchedCount) return notFound(res)
  return res.json({ message: 'Quiz removed.' })
}

async function writeTeacherQuiz(req, res, publishing) {
  const filter = teacherQuizFilter(req)
  if (!filter) return notFound(res)
  const parsed = readQuiz(req.body, publishing)
  if (parsed.error) return res.status(400).json({ error: parsed.error })

  const update = parsed.quiz
  if (publishing) {
    await TeacherQuiz.init()
    Object.assign(update, {
      status: 'published',
      joinCode: randomBytes(12).toString('base64url'),
      publishedAt: new Date(),
    })
  }
  const draftFilter = { ...filter, status: 'draft' }
  if (update.questionCount === undefined) draftFilter.questionCount = { $exists: false }
  const quiz = await TeacherQuiz.findOneAndUpdate(draftFilter, { $set: update }, { new: true }).lean()
  if (quiz) return res.json({ quiz })
  const existing = await TeacherQuiz.findOne(filter).select('status').lean()
  if (!existing) return notFound(res)
  if (existing.status === 'draft') return res.status(400).json({ error: CHOOSE_TOTAL })
  return res.status(409).json({ error: 'Published quizzes are locked. Refresh to see the latest version.' })
}

export function saveTeacherQuiz(req, res) {
  return writeTeacherQuiz(req, res, false)
}

export function publishTeacherQuiz(req, res) {
  return writeTeacherQuiz(req, res, true)
}

function scorePercentage(attempt) {
  return attempt.correct * 100 / attempt.total
}

function publicScore(attempt) {
  if (!attempt) return null
  return {
    correct: attempt.correct,
    total: attempt.total,
    percentage: Math.round(scorePercentage(attempt)),
    submittedAt: attempt.submittedAt,
  }
}

function teacherResult(attempt) {
  return {
    id: attempt._id,
    studentName: attempt.studentId?.fullName || 'Removed student',
    institution: attempt.studentId?.university,
    ...publicScore(attempt),
  }
}

function groupTeacherResults(attempts) {
  if (attempts.length === 0) return { averagePercentage: null, best: [], closestToAverage: [], lowest: [] }

  const scored = attempts.map(attempt => ({ attempt, percentage: scorePercentage(attempt) }))
  const percentages = scored.map(({ percentage }) => percentage)
  const highestScore = Math.max(...percentages)
  const lowestScore = Math.min(...percentages)
  const average = percentages.reduce((sum, percentage) => sum + percentage, 0) / percentages.length

  const best = scored.filter(({ percentage }) => percentage === highestScore)
  const lowest = highestScore === lowestScore ? [] : scored.filter(({ percentage }) => percentage === lowestScore)
  const middle = scored.filter(({ percentage }) => percentage > lowestScore && percentage < highestScore)
  const distanceFromAverage = ({ percentage }) => Math.round(Math.abs(percentage - average) * 1e9)
  const nearestDistance = Math.min(...middle.map(distanceFromAverage))
  const closestToAverage = middle.filter(result => distanceFromAverage(result) === nearestDistance)
  const getAttempt = ({ attempt }) => attempt

  return {
    averagePercentage: Math.round(average * 10) / 10,
    best: best.map(getAttempt),
    closestToAverage: closestToAverage.map(getAttempt),
    lowest: lowest.map(getAttempt),
  }
}

export async function listTeacherQuizResults(req, res) {
  const filter = teacherQuizFilter(req)
  const quiz = filter && await TeacherQuiz.exists(filter)
  if (!quiz) return notFound(res)

  const pageSize = 25
  const [{ attempts, totals }] = await TeacherQuizAttempt.aggregate([
    { $match: { quizId: quiz._id } },
    { $project: { studentId: 1, correct: 1, total: 1, submittedAt: 1 } },
    { $facet: {
      attempts: [{ $sort: { submittedAt: -1, _id: -1 } }, { $limit: MAX_VISIBLE_RESULTS }],
      totals: [{ $count: 'studentCount' }],
    } },
  ])

  const studentCount = attempts.length
  const totalPages = Math.max(1, Math.ceil(studentCount / pageSize))
  const page = Math.min(readPage(req.query.page), totalPages)
  const results = attempts.slice((page - 1) * pageSize, page * pageSize)
  const { averagePercentage, best, closestToAverage, lowest } = groupTeacherResults(attempts)
  await TeacherQuizAttempt.populate([...new Set([...results, ...best, ...closestToAverage, ...lowest])], {
    path: 'studentId', select: 'fullName university',
  })

  return res.json({
    results: results.map(teacherResult),
    summary: {
      studentCount,
      totalStudentCount: totals[0]?.studentCount ?? 0,
      averagePercentage,
      best: best.map(teacherResult),
      closestToAverage: closestToAverage.map(teacherResult),
      lowest: lowest.map(teacherResult),
    },
    page,
    totalPages,
  })
}

async function getPublishedQuiz(req, res) {
  if (!mongoose.isObjectIdOrHexString(req.studentId) || !await Student.exists({ _id: req.studentId })) {
    res.status(401).json({ error: 'Sign in with an active student account.' })
    return null
  }
  const { code } = req.params
  const quiz = /^[\w-]{16}$/.test(code) && await TeacherQuiz.findOne({ joinCode: code, status: 'published' }).lean()
  if (!quiz) notFound(res)
  return quiz
}

export async function joinTeacherQuiz(req, res) {
  const quiz = await getPublishedQuiz(req, res)
  if (!quiz) return
  const attempt = await TeacherQuizAttempt.findById(`${quiz._id}:${req.studentId}`).select('correct total submittedAt').lean()
  return res.json({
    quiz: {
      title: quiz.title,
      description: quiz.description,
      secondsPerQuestion: quiz.secondsPerQuestion ?? null,
      questions: quiz.questions.map(({ competencyId, question, options }) => ({ competencyId, question, options })),
    },
    result: publicScore(attempt),
  })
}

export async function submitTeacherQuiz(req, res) {
  const quiz = await getPublishedQuiz(req, res)
  if (!quiz) return
  const answers = req.body?.answers
  if (!Array.isArray(answers) || answers.length !== quiz.questions.length ||
      answers.some((answer) => answer !== null && !ANSWER_IDS.includes(answer))) {
    return res.status(400).json({ error: 'Send one valid choice or an unanswered value for each question.' })
  }

  const id = `${quiz._id}:${req.studentId}`
  const score = quiz.questions.reduce((total, question, i) => total + Number(question.correctAnswer === answers[i]), 0)
  let attempt
  try {
    attempt = await TeacherQuizAttempt.findOneAndUpdate({ _id: id }, {
      $setOnInsert: {
        quizId: quiz._id, studentId: req.studentId,
        correct: score, total: quiz.questions.length, submittedAt: new Date(),
      },
    }, { upsert: true, new: true }).lean()
  } catch (error) {
    if (error.code !== 11000) throw error
    attempt = await TeacherQuizAttempt.findById(id).lean()
  }
  return res.json({ result: publicScore(attempt) })
}
