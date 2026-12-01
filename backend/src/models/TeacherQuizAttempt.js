import mongoose from 'mongoose'

const schema = new mongoose.Schema({
  _id: String,
  quizId: { type: mongoose.Schema.Types.ObjectId, ref: 'TeacherQuiz', required: true, index: true },
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
  correct: { type: Number, required: true },
  total: { type: Number, required: true },
  submittedAt: { type: Date, required: true },
})

export default mongoose.models.TeacherQuizAttempt || mongoose.model('TeacherQuizAttempt', schema)
