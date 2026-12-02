import mongoose from 'mongoose'

const optionSchema = new mongoose.Schema({
  id: { type: String, required: true },
  text: { type: String, required: true },
}, { _id: false })

const questionSchema = new mongoose.Schema({
  competencyId: { type: String, required: true },
  question: { type: String, required: true },
  options: [optionSchema],
  correctAnswer: { type: String, required: true },
  explanation: String,
  bankQuestionId: String,
}, { _id: false })

const schema = new mongoose.Schema({
  teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'Teacher', required: true, index: true },
  title: { type: String, required: true },
  description: String,
  questionCount: Number,
  secondsPerQuestion: Number,
  questions: [questionSchema],
  status: { type: String, enum: ['draft', 'published'], default: 'draft' },
  joinCode: { type: String, unique: true, sparse: true },
  publishedAt: Date,
}, { timestamps: true })

export default mongoose.models.TeacherQuiz || mongoose.model('TeacherQuiz', schema)
