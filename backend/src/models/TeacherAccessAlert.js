import mongoose from 'mongoose'

const schema = new mongoose.Schema({
  email: { type: String, required: true },
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student' },
  reason: { type: String, enum: ['student-session', 'student-email'], required: true },
  createdAt: { type: Date, default: Date.now, index: true },
})

export default mongoose.models.TeacherAccessAlert || mongoose.model('TeacherAccessAlert', schema)
