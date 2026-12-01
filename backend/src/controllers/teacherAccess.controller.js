import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import { getOptionalStudentId } from '../middleware/requireStudent.js'
import Student from '../models/Student.js'
import Teacher from '../models/Teacher.js'
import TeacherAccessAlert from '../models/TeacherAccessAlert.js'
import { signTeacherToken, teacherAuthConfigured } from '../utils/teacherAuth.js'
import { enforceTeacherRateLimit } from '../utils/teacherRateLimit.js'

const ONE_DAY = 24 * 60 * 60 * 1000
// Older requests that were waiting on email activation still need the updated form.
const PENDING_STATUSES = ['pending', 'invited']
const ACCESS_STATUSES = ['pending', 'active', 'rejected', 'revoked']
const REQUEST_DETAILS = 'fullName email university departmentEmail mobileNumber hodEmail'
const PAGE_SIZE = 25
const ALERT_PAGE_SIZE = 30
const INACTIVE_LOGIN_HASH = '$2b$12$pzpHLWHz8krH.k56XH.5n.7262actk3KxfAI8aRJjrsXz7SgMMazi'
const ACCEPTED = { message: 'Your request was received. You can sign in after admin approval.' }
const CHANGED = { error: 'This request has already changed. Refresh and try again.' }

function text(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function readPage(value) {
  const page = Number(value)
  return Number.isSafeInteger(page) ? Math.max(1, Math.min(10000, page)) : 1
}

function normalizeEmail(value) {
  const email = text(value).toLowerCase()
  return email.length <= 254 && /^[^\s@,<>]+@[^\s@,<>]+\.[^\s@,<>]+$/.test(email) ? email : ''
}

function validPassword(password) {
  return typeof password === 'string' && password.length >= 8 && Buffer.byteLength(password, 'utf8') <= 72
}

function hasRegistrationDetails(request) {
  return Boolean(request.university && request.departmentEmail && request.passwordHash)
}

function readRegistration(body) {
  const fullName = text(body?.fullName)
  const university = text(body?.university)
  if (fullName.length < 2 || fullName.length > 100 || university.length < 2 || university.length > 150) {
    return { error: 'Enter your full name and university.' }
  }

  const email = normalizeEmail(body?.email)
  if (!email) return { error: 'Enter a valid university email for sign-in.' }
  const departmentEmail = normalizeEmail(body?.departmentEmail)
  if (!departmentEmail) return { error: 'Enter the official CS department email.' }
  const hodContact = text(body?.hodEmail)
  const hodEmail = normalizeEmail(hodContact)
  if (hodContact && !hodEmail) return { error: 'Enter a valid CS Head of Department email.' }

  const phone = text(body?.mobileNumber)
  const mobileNumber = phone.replace(/[(). -]/g, '')
  if (phone && (phone.length > 24 || !/^\+?\d{7,15}$/.test(mobileNumber))) {
    return { error: 'Enter a valid mobile number with 7–15 digits.' }
  }

  if (!validPassword(body?.password)) {
    return { error: 'Use a password of at least 8 characters and at most 72 UTF-8 bytes.' }
  }

  return { details: { fullName, university, email, departmentEmail, mobileNumber, hodEmail } }
}

function recordBlockedRequest(email, student, reason) {
  return TeacherAccessAlert.create({ email, studentId: student._id, reason })
}

export async function requestTeacherAccess(req, res) {
  const { details, error } = readRegistration(req.body)
  if (error) return res.status(400).json({ error })
  const { email } = details
  if (!await enforceTeacherRateLimit(req, res, 'request', { email, perEmail: 4 })) return

  const studentId = getOptionalStudentId(req)
  const signedInStudent = mongoose.isObjectIdOrHexString(studentId) ? await Student.exists({ _id: studentId }) : null
  const matchingStudent = signedInStudent || await Student.exists({ email })
  if (matchingStudent) {
    await recordBlockedRequest(email, matchingStudent, signedInStudent ? 'student-session' : 'student-email')
    // The response does not disclose which email addresses have student accounts.
    return res.status(202).json(ACCEPTED)
  }

  await Teacher.init()
  const existing = await Teacher.findOne({ email }).select('status +passwordHash').lean()
  if (existing && (!PENDING_STATUSES.includes(existing.status) || existing.passwordHash)) {
    return res.status(202).json(ACCEPTED)
  }

  const passwordHash = await bcrypt.hash(req.body.password, 12)
  const registration = { ...details, passwordHash, status: 'pending' }
  if (existing) {
    await Teacher.updateOne({
      _id: existing._id,
      status: { $in: PENDING_STATUSES },
      passwordHash: null,
    }, { $set: registration, $unset: { institution: 1 } })
  } else {
    try {
      await Teacher.create(registration)
    } catch (error) {
      if (error.code !== 11000) throw error
    }
  }
  return res.status(202).json(ACCEPTED)
}

export async function getTeacherAccessSummary(_req, res) {
  const [pending, blocked] = await Promise.all([
    Teacher.countDocuments({ status: { $in: PENDING_STATUSES } }),
    TeacherAccessAlert.countDocuments({ createdAt: { $gte: new Date(Date.now() - ONE_DAY) } }),
  ])
  return res.json({ pending, blocked })
}

export async function getTeacherAccessRequests(req, res) {
  const { status = 'pending' } = req.query
  if (!ACCESS_STATUSES.includes(status)) return res.status(400).json({ error: 'Choose a valid request status.' })

  const page = readPage(req.query.page)
  const filter = { status: status === 'pending' ? { $in: PENDING_STATUSES } : status }
  const [records, total, alertCount] = await Promise.all([
    Teacher.find(filter).select(REQUEST_DETAILS + ' institution status createdAt activatedAt reviewedAt +passwordHash')
      .sort({ createdAt: -1, _id: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean(),
    Teacher.countDocuments(filter),
    TeacherAccessAlert.countDocuments(),
  ])
  const alertsTotalPages = Math.max(1, Math.ceil(alertCount / ALERT_PAGE_SIZE))
  const alertsPage = Math.min(readPage(req.query.alertsPage), alertsTotalPages)
  const alerts = await TeacherAccessAlert.find().select('email studentId reason createdAt')
    .sort({ createdAt: -1, _id: -1 }).skip((alertsPage - 1) * ALERT_PAGE_SIZE).limit(ALERT_PAGE_SIZE)
    .populate('studentId', 'fullName email').lean()
  const requests = records.map(({ passwordHash, institution, ...record }) => ({
    ...record,
    university: record.university || institution,
    status: PENDING_STATUSES.includes(record.status) ? 'pending' : record.status,
    canApprove: record.status === 'pending' && hasRegistrationDetails({ ...record, passwordHash }),
  }))
  return res.json({
    requests, page, totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    alerts, alertsPage, alertsTotalPages,
  })
}

async function approveTeacher(id, admin, res) {
  const request = await Teacher.findById(id).select(REQUEST_DETAILS + ' status +passwordHash').lean()
  if (!request) return res.status(404).json({ error: 'Teacher request not found.' })
  if (!PENDING_STATUSES.includes(request.status)) return res.status(409).json(CHANGED)
  if (request.status !== 'pending' || !hasRegistrationDetails(request)) {
    return res.status(409).json({ error: 'Ask this applicant to submit the updated teacher request form first.' })
  }

  const student = await Student.exists({ email: request.email })
  if (student) {
    await recordBlockedRequest(request.email, student, 'student-email')
    return res.status(409).json({ error: 'This email matches a student account. Approval was blocked.' })
  }

  const now = new Date()
  const result = await Teacher.updateOne({ _id: id, status: 'pending', passwordHash: request.passwordHash }, {
    $set: { status: 'active', reviewedBy: admin, reviewedAt: now, activatedAt: now },
  })
  if (!result.matchedCount) return res.status(409).json(CHANGED)
  return res.json({ message: 'Teacher approved. They can now sign in.' })
}

export async function updateTeacherAccess(req, res) {
  const { id } = req.params
  const { action } = req.body || {}
  if (!mongoose.isObjectIdOrHexString(id) || !['approve', 'reject', 'revoke'].includes(action)) {
    return res.status(400).json({ error: 'Invalid teacher access action.' })
  }
  if (action === 'approve') return approveTeacher(id, req.admin.sub, res)

  const rejecting = action === 'reject'
  const result = await Teacher.updateOne({
    _id: id,
    status: rejecting ? { $in: PENDING_STATUSES } : 'active',
  }, {
    $set: { status: rejecting ? 'rejected' : 'revoked', reviewedBy: req.admin.sub, reviewedAt: new Date() },
    $unset: { passwordHash: 1 },
  })
  if (!result.matchedCount) return res.status(409).json(CHANGED)
  return res.json({ message: rejecting ? 'Request rejected.' : 'Teacher removed. Their access has ended.' })
}

export async function removeBlockedTeacherRequest(req, res) {
  const { id } = req.params
  if (!mongoose.isObjectIdOrHexString(id)) return res.status(400).json({ error: 'Invalid blocked request.' })

  const { deletedCount } = await TeacherAccessAlert.deleteOne({ _id: id })
  if (!deletedCount) return res.status(404).json({ error: 'Blocked request not found.' })
  return res.json({ message: 'Blocked request removed.' })
}

export async function loginTeacher(req, res) {
  const email = normalizeEmail(req.body?.email)
  const password = req.body?.password
  if (!email || !validPassword(password)) return res.status(400).json({ error: 'Enter your university email and password.' })
  if (!teacherAuthConfigured()) return res.status(503).json({ error: 'Teacher sign-in is unavailable.' })
  if (!await enforceTeacherRateLimit(req, res, 'login', { email, perEmail: 8 })) return

  const teacher = await Teacher.findOne({ email, status: 'active' }).select('email +passwordHash').lean()
  const matches = await bcrypt.compare(password, teacher?.passwordHash || INACTIVE_LOGIN_HASH)
  if (!teacher?.passwordHash || !matches) return res.status(401).json({ error: 'Check your email and password. You can sign in after admin approval.' })
  return res.json({ token: signTeacherToken(teacher._id) })
}
