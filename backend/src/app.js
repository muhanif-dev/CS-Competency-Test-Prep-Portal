import express from 'express'
import cors from 'cors'
import questionsRouter from './routes/questions.routes.js'
import liveQuizRouter from './routes/liveQuiz.routes.js'
import adminRouter from './routes/admin.routes.js'
import authRouter from './routes/auth.routes.js'
import studentRouter from './routes/student.routes.js'
import { adminTeacherRouter, studentTeacherQuizRouter, teacherRouter } from './routes/teacher.routes.js'


const allowedOrigins = (process.env.CLIENT_ORIGIN || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean)

const corsOptions = {
  origin(origin, callback) {
    // No Origin header (curl, server-to-server, some mobile clients) — allow.
    if (!origin) return callback(null, true)
    // No whitelist configured — allow any origin.
    if (allowedOrigins.length === 0) return callback(null, true)
    if (allowedOrigins.includes(origin)) return callback(null, true)
    return callback(new Error(`Origin ${origin} not allowed by CORS`))
  },
}

const app = express()

app.use(cors(corsOptions))
app.use('/api/teacher', teacherRouter)
app.use(express.json())

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' })
})

app.use('/api/questions', questionsRouter)
app.use('/api/live-quiz', liveQuizRouter)
app.use('/api/admin/teacher-access', adminTeacherRouter)
app.use('/api/admin', adminRouter)
app.use('/api/auth', authRouter)
app.use('/api/student', studentRouter)
app.use('/api/teacher-quizzes', studentTeacherQuizRouter)

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found.' })
})

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err)
  res.status(500).json({ error: 'Internal server error.' })
})

export default app
