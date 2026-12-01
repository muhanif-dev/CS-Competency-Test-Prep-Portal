import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import Teacher from '../models/Teacher.js'

const SESSION_ISSUER = 'cs-prep-teacher'

export function teacherAuthConfigured() {
  const secret = process.env.TEACHER_JWT_SECRET
  return Boolean(secret?.trim().length >= 32 && secret !== process.env.JWT_SECRET && secret !== process.env.ADMIN_JWT_SECRET)
}

export function signTeacherToken(id) {
  return jwt.sign({ role: 'teacher' }, process.env.TEACHER_JWT_SECRET, {
    algorithm: 'HS256',
    subject: String(id),
    issuer: SESSION_ISSUER,
    expiresIn: '12h',
  })
}

export async function requireTeacher(req, res, next) {
  if (!teacherAuthConfigured()) {
    return res.status(503).json({ error: 'Teacher sign-in is unavailable.' })
  }

  const token = /^Bearer (\S+)$/.exec(req.get('authorization') || '')?.[1]
  let payload
  try {
    payload = jwt.verify(token, process.env.TEACHER_JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: SESSION_ISSUER,
    })
  } catch {
    return res.status(401).json({ error: 'Sign in with an approved teacher account.' })
  }

  if (payload.role !== 'teacher' || !mongoose.isObjectIdOrHexString(payload.sub)) {
    return res.status(403).json({ error: 'Teacher access is required.' })
  }

  req.teacher = await Teacher.findOne({ _id: payload.sub, status: 'active' })
    .select('fullName email')
    .lean()
  if (!req.teacher) return res.status(403).json({ error: 'This teacher account is inactive.' })
  next()
}
