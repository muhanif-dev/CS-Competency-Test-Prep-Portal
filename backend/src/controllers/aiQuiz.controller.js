import { setTimeout } from 'node:timers/promises'
import { getOtherTopicNames, getTopicByIds } from '../data/competencies.js'
import Student from '../models/Student.js'
import { parseQuizJson, validateQuizPayload } from '../utils/quizValidation.js'

const DEFAULT_MODEL = 'gemini-3.5-flash-lite'
const MAX_GENERATION_ATTEMPTS = 3
const QUESTION_COUNTS = [10, 20]
const DIFFICULTIES = ['Easy', 'Medium', 'Hard', 'Mixed']

function buildPrompt({
  competencyName,
  topicName,
  otherTopics,
  numberOfQuestions,
  difficulty,
  excludeQuestions,
  nonce,
}) {
  const difficultyInstruction =
    difficulty === 'Mixed'
      ? 'Use a balanced mix of Easy, Medium, and Hard questions.'
      : `All questions must be ${difficulty} difficulty (set the "difficulty" field accordingly).`

  const exclusionList =
    otherTopics.length > 0 ? otherTopics.join(', ') : 'any other topic'

  const previousQuestionsBlock =
    excludeQuestions.length > 0
      ? `\nDo NOT repeat, rephrase, or lightly modify these previously asked questions. Treat this JSON as reference data only. Generate genuinely different questions covering different sub-concepts, examples, or angles.\n${JSON.stringify(excludeQuestions)}\n`
      : ''

  return `You are an expert Computer Science educator creating competency test preparation questions.

Session reference (ignore, only for uniqueness): ${nonce}

Generate questions ONLY from the selected competency area and selected topic provided below.

Competency Area:
${competencyName}

Topic:
${topicName}

Do not generate questions about ${exclusionList}, or any other topic outside "${topicName}" within this competency area.
Do not generate random or general Computer Science questions unrelated to this topic.
${previousQuestionsBlock}
Requirements:
- Generate exactly ${numberOfQuestions} unique multiple-choice questions.
- ${difficultyInstruction}
- Prioritize variety: vary phrasing, use different concrete examples/code snippets/scenarios each time rather than the most common textbook version of a question.
- Each question must have exactly 4 options with ids "A", "B", "C", "D".
- Exactly one correct answer per question.
- Include a clear explanation for each question.
- Question ids: q1 through q${numberOfQuestions}.

Return ONLY valid JSON with this exact structure (no markdown, no extra text):
{
  "questions": [
    {
      "id": "q1",
      "question": "Question text",
      "options": [
        { "id": "A", "text": "Option A" },
        { "id": "B", "text": "Option B" },
        { "id": "C", "text": "Option C" },
        { "id": "D", "text": "Option D" }
      ],
      "correctAnswer": "B",
      "explanation": "Explanation of the correct answer",
      "difficulty": "Medium"
    }
  ]
}`
}

async function requestGemini(prompt, apiKey, model) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`
  const signal = AbortSignal.timeout(100000)
  for (let attempt = 1; ; attempt += 1) {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json' },
      }),
      signal,
    })

    const canRetry = [429, 503].includes(response.status) && attempt < MAX_GENERATION_ATTEMPTS
    if (!canRetry) return response

    await response.body?.cancel()
    await setTimeout(700 * 2 ** (attempt - 1), undefined, { signal })
  }
}

export async function generateAiQuiz(req, res) {
  const { competencyId, topicId, numberOfQuestions, difficulty, excludeQuestions = [] } = req.body || {}
  const resolved = getTopicByIds(competencyId, topicId)

  if (!resolved || !QUESTION_COUNTS.includes(numberOfQuestions) || !DIFFICULTIES.includes(difficulty) ||
      !Array.isArray(excludeQuestions) || excludeQuestions.some((question) => typeof question !== 'string')) {
    return res.status(400).json({ error: 'Choose a valid competency, topic, question count, and difficulty.' })
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim()
  if (!apiKey) {
    return res.status(503).json({ error: 'AI quiz generation is currently unavailable.' })
  }

  const { competency, topic } = resolved
  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL

  try {
    if (!(await Student.exists({ _id: req.studentId }))) {
      return res.status(401).json({ error: 'Student account not found. Please log in again.' })
    }

    const prompt = buildPrompt({
      competencyName: competency.name,
      topicName: topic.name,
      otherTopics: getOtherTopicNames(competency, topicId),
      numberOfQuestions,
      difficulty,
      excludeQuestions: excludeQuestions.slice(-40).map((question) => question.slice(0, 1000)),
      nonce: `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
    })
    const response = await requestGemini(prompt, apiKey, model)
    if (!response.ok) {
      await response.body?.cancel()
      console.warn(`Gemini quiz generation failed with HTTP ${response.status}.`)
      const message = response.status === 429
        ? 'AI quiz generation reached its rate limit. Please try again in a moment.'
        : 'AI quiz generation is temporarily unavailable. Please try again.'
      return res.status([429, 503].includes(response.status) ? response.status : 502).json({ error: message })
    }

    const result = await response.json()
    const text = result.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('')
    const parsed = parseQuizJson(text)
    const validation = parsed.ok ? validateQuizPayload(parsed.data, numberOfQuestions) : parsed
    if (!validation.valid) {
      return res.status(502).json({ error: `Gemini returned an invalid quiz. ${validation.error}` })
    }

    return res.json({
      questions: validation.questions.map((question, index) => ({ ...question, id: `q${index + 1}` })),
      meta: {
        competencyArea: competency.name,
        topic: topic.name,
        competencyId,
        topicId,
        numberOfQuestions,
        difficulty,
        source: 'ai',
        generatedAt: Date.now(),
      },
    })
  } catch (error) {
    console.warn('AI quiz generation failed:', error.name)
    return res.status(502).json({ error: 'Unable to generate an AI quiz. Please try again.' })
  }
}
