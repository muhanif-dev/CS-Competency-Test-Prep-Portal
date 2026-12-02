import { createHash } from 'node:crypto'
import mongoose from 'mongoose'
import { questionModels } from '../models/practiceQuestionModels.js'
import { NSCT_QUESTIONS_BY_SUBJECT, SUBJECT_MAP } from './questionPool.js'

const OPTION_IDS = ['A', 'B', 'C', 'D']
const PRACTICE_CACHE_MS = 30_000
const bundledBanks = new Map()
const practiceBanks = new Map()

export function legacyBankQuestionId(subject, prompt) {
  return createHash('sha256').update(`${subject}:${prompt.trim()}`).digest('hex')
}

function bankFromQuestions(subject, practiceQuestions = []) {
  const bank = new Map()
  const conflictingAnswers = new Set()
  const bundled = SUBJECT_MAP[subject].questions
  const nsct = NSCT_QUESTIONS_BY_SUBJECT.get(subject) ?? []
  for (const item of [...practiceQuestions, ...bundled, ...nsct]) {
    if (typeof item.question !== 'string' || !Array.isArray(item.options)) continue
    const question = item.question.trim()
    if (!question) continue
    const options = OPTION_IDS.map((id) => {
      const text = item.options.find((option) => option?.id === id)?.text
      return { id, text: typeof text === 'string' ? text.trim() : '' }
    })
    const correctAnswer = options.some((option) => option.id === item.correctAnswer && option.text) ? item.correctAnswer : ''
    const prompt = question.replace(/^\s*(?:Q\s*\d+[.):]|\d+[.)])\s*/i, '').replace(/\r\n/g, '\n')
    const id = createHash('sha256').update(JSON.stringify([subject, prompt, options.map((option) => option.text)])).digest('hex')
    const legacyId = legacyBankQuestionId(subject, question)
    const existing = bank.get(id)
    if (existing) {
      if (!existing.legacyBankQuestionIds.includes(legacyId)) existing.legacyBankQuestionIds.push(legacyId)
      existing.topic ||= item.topic
      if (!correctAnswer || conflictingAnswers.has(id)) continue
      if (existing.correctAnswer && existing.correctAnswer !== correctAnswer) {
        conflictingAnswers.add(id)
        existing.correctAnswer = ''
        existing.explanation = ''
      } else if (!existing.correctAnswer) {
        existing.correctAnswer = correctAnswer
        existing.explanation = item.explanation
      }
      continue
    }
    bank.set(id, {
      id, bankQuestionId: id, legacyBankQuestionIds: [legacyId], competencyId: subject,
      question, options, correctAnswer, topic: item.topic, explanation: item.explanation,
    })
  }
  return [...bank.values()]
}

function bundledBank(subject) {
  if (!bundledBanks.has(subject)) bundledBanks.set(subject, bankFromQuestions(subject))
  return bundledBanks.get(subject)
}

export function getTeacherBankQuestions(subject) {
  if (mongoose.connection.readyState !== 1) return bundledBank(subject)
  const now = Date.now()
  const cached = practiceBanks.get(subject)
  if (cached && now < cached.expiresAt) return cached.questions

  const questions = questionModels[subject].find().sort({ _id: 1 })
    .select('question options topic correctAnswer explanation').lean().maxTimeMS(5000).exec()
    .then((items) => items.length ? bankFromQuestions(subject, items) : bundledBank(subject))
    .catch((error) => {
      console.warn('Teacher question bank could not load practice questions:', error.message)
      return bundledBank(subject)
    })
  practiceBanks.set(subject, { questions, expiresAt: now + PRACTICE_CACHE_MS })
  return questions
}
