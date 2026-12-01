import { createHash } from 'node:crypto'
import { isIP } from 'node:net'
import mongoose from 'mongoose'

const bucketSchema = new mongoose.Schema({
  _id: String,
  count: Number,
  expiresAt: { type: Date, expires: 0 },
}, { versionKey: false })
const Bucket = mongoose.models.TeacherRateLimit || mongoose.model('TeacherRateLimit', bucketSchema)
const WINDOW_MS = 15 * 60 * 1000

async function checkBucket(operation, key, limit, end) {
  const id = createHash('sha256').update(JSON.stringify([operation, key, end])).digest('hex')
  const update = { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(end) } }
  const options = { new: true, upsert: true }
  let bucket
  try {
    bucket = await Bucket.findOneAndUpdate({ _id: id }, update, options)
  } catch (error) {
    if (error.code !== 11000) throw error
    bucket = await Bucket.findOneAndUpdate({ _id: id }, update, { new: true })
  }
  return bucket?.count <= limit
}

export async function enforceTeacherRateLimit(req, res, operation, { email, perEmail = 6, perIp = 30 } = {}) {
  const forwardedIp = process.env.VERCEL === '1' && req.get('x-vercel-forwarded-for')
  const ip = forwardedIp && isIP(forwardedIp) ? forwardedIp : req.ip
  const end = (Math.floor(Date.now() / WINDOW_MS) + 1) * WINDOW_MS
  const ipAllowed = await checkBucket(operation, ['ip', ip], perIp, end)
  if (ipAllowed && (!email || await checkBucket(operation, ['email', email], perEmail, end))) return true

  res.set('Retry-After', String(Math.max(1, Math.ceil((end - Date.now()) / 1000))))
  res.status(429).json({ error: 'Too many attempts. Please wait and try again.' })
  return false
}
