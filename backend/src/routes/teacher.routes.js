import express from 'express'
import {
  getTeacherAccessRequests,
  getTeacherAccessSummary,
  loginTeacher,
  removeBlockedTeacherRequest,
  requestTeacherAccess,
  updateTeacherAccess,
} from '../controllers/teacherAccess.controller.js'
import {
  createTeacherQuiz,
  getTeacherBank,
  getTeacherQuiz,
  joinTeacherQuiz,
  listTeacherQuizResults,
  listTeacherQuizzes,
  publishTeacherQuiz,
  removeTeacherQuiz,
  saveTeacherQuiz,
  submitTeacherQuiz,
} from '../controllers/teacherQuiz.controller.js'
import { requireStudent } from '../middleware/requireStudent.js'
import { requireAdmin } from '../utils/adminAuth.js'
import { requireTeacher } from '../utils/teacherAuth.js'

export const teacherRouter = express.Router()
export const adminTeacherRouter = express.Router()
export const studentTeacherQuizRouter = express.Router()

const json = express.json()
const quizJson = express.json({ limit: '2mb' })
const handle = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next)

for (const router of [teacherRouter, adminTeacherRouter, studentTeacherQuizRouter]) {
  router.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
}

teacherRouter.post('/access-requests', json, handle(requestTeacherAccess))
teacherRouter.post('/login', json, handle(loginTeacher))
teacherRouter.use(handle(requireTeacher))
teacherRouter.get('/me', (req, res) => res.json({ teacher: req.teacher }))
teacherRouter.get('/bank', handle(getTeacherBank))
teacherRouter.post('/bank', quizJson, handle(getTeacherBank))
teacherRouter.get('/quizzes', handle(listTeacherQuizzes))
teacherRouter.post('/quizzes', quizJson, handle(createTeacherQuiz))
teacherRouter.get('/quizzes/:id', handle(getTeacherQuiz))
teacherRouter.put('/quizzes/:id', quizJson, handle(saveTeacherQuiz))
teacherRouter.delete('/quizzes/:id', handle(removeTeacherQuiz))
teacherRouter.post('/quizzes/:id/publish', quizJson, handle(publishTeacherQuiz))
teacherRouter.get('/quizzes/:id/results', handle(listTeacherQuizResults))

adminTeacherRouter.use(requireAdmin)
adminTeacherRouter.get('/summary', handle(getTeacherAccessSummary))
adminTeacherRouter.get('/', handle(getTeacherAccessRequests))
adminTeacherRouter.delete('/blocked-requests/:id', handle(removeBlockedTeacherRequest))
adminTeacherRouter.patch('/:id', handle(updateTeacherAccess))

studentTeacherQuizRouter.use(requireStudent)
studentTeacherQuizRouter.get('/:code', handle(joinTeacherQuiz))
studentTeacherQuizRouter.post('/:code/submit', handle(submitTeacherQuiz))
