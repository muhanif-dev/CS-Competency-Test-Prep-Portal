import mongoose from 'mongoose'

const teacherSchema = new mongoose.Schema({
  fullName: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  university: String,
  institution: String, // Previously stored university names.
  departmentEmail: String,
  mobileNumber: String,
  hodEmail: String,
  status: {
    type: String,
    enum: ['pending', 'invited', 'active', 'rejected', 'revoked'],
    default: 'pending',
    index: true,
  },
  passwordHash: { type: String, select: false },
  reviewedBy: String,
  reviewedAt: Date,
  activatedAt: Date,
}, { timestamps: true })

export default mongoose.models.Teacher || mongoose.model('Teacher', teacherSchema)
