import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { test } from 'node:test'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'

const mongoUri = process.env.TEACHER_TEST_MONGODB_URI

test('teacher requests, one-click approval, permissions, and scoring', async (t) => {
  assert.match(mongoUri || '', /^mongodb:\/\/(?:127\.0\.0\.1|localhost)(?::\d{1,5})?\/?$/, 'Set TEACHER_TEST_MONGODB_URI to a local MongoDB server.')
  Object.assign(process.env, {
    JWT_SECRET: 'test-student-signing-secret-only',
    ADMIN_USERNAME: 'quiz-test-admin',
    ADMIN_PASSWORD: 'quiz-test-admin-password',
    ADMIN_JWT_SECRET: 'test-admin-signing-secret-only',
    TEACHER_JWT_SECRET: 'test-teacher-signing-secret-at-least-32-characters',
  })
  await mongoose.connect(mongoUri, { dbName: 'teacher_test_' + randomUUID().replaceAll('-', '') })
  t.after(async () => {
    try {
      await mongoose.connection.dropDatabase()
    } finally {
      await mongoose.disconnect()
    }
  })

  const { default: app } = await import('../app.js')
  const { default: Teacher } = await import('../models/Teacher.js')
  const { default: Student } = await import('../models/Student.js')
  const { default: TeacherAccessAlert } = await import('../models/TeacherAccessAlert.js')
  const { default: TeacherQuizAttempt } = await import('../models/TeacherQuizAttempt.js')
  const { default: TeacherQuiz } = await import('../models/TeacherQuiz.js')
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => new Promise((resolve) => server.close(resolve)))

  const httpFetch = globalThis.fetch
  t.mock.method(globalThis, 'fetch', async () => assert.fail('Teacher approval should make no external requests.'))

  async function request(path, { method = 'GET', body, token, expected = 200 } = {}) {
    const response = await httpFetch('http://127.0.0.1:' + server.address().port + '/api' + path, {
      method,
      headers: {
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const data = await response.json()
    assert.equal(response.status, expected, method + ' ' + path + ': ' + (data.error || ''))
    return data
  }

  const password = 'teacher-test-password'
  const studentEmail = 'student@example.invalid'
  const registerStudent = (email) => request('/auth/register', {
    method: 'POST', expected: 201,
    body: { fullName: 'Test Student', email, university: 'Test University', password },
  })
  const { token: studentToken, student } = await registerStudent(studentEmail)
  const { token: adminToken } = await request('/admin/login', {
    method: 'POST', body: { username: process.env.ADMIN_USERNAME, password: process.env.ADMIN_PASSWORD },
  })
  const teacherEmail = 'teacher1@example.invalid'
  const otherEmail = 'teacher2@example.invalid'
  const applicant = (email) => ({
    fullName: 'Test Teacher',
    university: 'Test University',
    email,
    departmentEmail: 'cs@example.invalid',
    mobileNumber: '+92 300 1234567',
    hodEmail: 'hod@example.invalid',
    password,
  })
  const apply = (email, { token, expected = 202, details } = {}) => request('/teacher/access-requests', {
    method: 'POST', body: { ...applicant(email), ...details }, token, expected,
  })
  const login = (email, expected = 200, submittedPassword = password) => request('/teacher/login', {
    method: 'POST', body: { email, password: submittedPassword }, expected,
  })
  const review = (id, action = 'approve', expected = 200, token = adminToken) =>
    request('/admin/teacher-access/' + id, { method: 'PATCH', body: { action }, token, expected })

  await t.test('requires CS contact and password fields and blocks known student requests', async () => {
    const missingDepartment = await apply(teacherEmail, { expected: 400, details: { departmentEmail: '' } })
    assert.match(missingDepartment.error, /CS department email/)
    await apply(teacherEmail, { expected: 400, details: { mobileNumber: 'invalid' } })
    await apply(teacherEmail, { expected: 400, details: { hodEmail: 'invalid' } })
    await apply(teacherEmail, { expected: 400, details: { password: '' } })
    const pending = await apply(teacherEmail, { details: { status: 'active' } })
    assert.deepEqual(await apply(studentEmail), pending)
    assert.deepEqual(await apply('other-address@example.invalid', { token: studentToken }), pending)
    await request('/admin/teacher-access', { expected: 401 })
    const details = await request('/admin/teacher-access', { token: adminToken })
    assert.equal(details.requests.length, 1)
    const registration = details.requests[0]
    assert.equal(registration.status, 'pending')
    assert.equal(registration.email, teacherEmail)
    assert.equal(registration.university, 'Test University')
    assert.equal(registration.departmentEmail, 'cs@example.invalid')
    assert.equal(registration.mobileNumber, '+923001234567')
    assert.equal(registration.hodEmail, 'hod@example.invalid')
    assert.equal(registration.canApprove, true)
    assert.ok(registration.createdAt)
    assert.equal('passwordHash' in registration, false)
    assert.deepEqual(new Set(details.alerts.map((item) => item.reason)), new Set(['student-email', 'student-session']))
    assert.ok(details.alerts.every((item) => item.studentId.fullName === 'Test Student'))
    assert.deepEqual(await request('/admin/teacher-access/summary', { token: adminToken }), { pending: 1, blocked: 2 })
    await login(teacherEmail, 401)
    await review(registration._id, 'approve', 403, studentToken)
    await request('/teacher/bank?subject=databases', { token: studentToken, expected: 401 })
  })

  await t.test('only admins can remove blocked requests and older alerts stay reachable', async () => {
    await TeacherAccessAlert.insertMany(Array.from({ length: 29 }, (_, index) => ({
      email: `older-${index}@example.invalid`,
      studentId: student._id,
      reason: 'student-email',
      createdAt: new Date(Date.UTC(2020, 0, index + 1)),
    })))
    const list = '/admin/teacher-access?alertsPage=2'
    const olderPage = await request(list, { token: adminToken })
    assert.equal(olderPage.alertsPage, 2)
    assert.equal(olderPage.alertsTotalPages, 2)
    assert.deepEqual(olderPage.alerts.map((item) => item.email), ['older-0@example.invalid'])

    const remove = (id, token, expected) => request('/admin/teacher-access/blocked-requests/' + id, {
      method: 'DELETE', token, expected,
    })
    const olderId = olderPage.alerts[0]._id
    await remove(olderId, undefined, 401)
    await remove(olderId, studentToken, 403)
    await remove('invalid', adminToken, 400)
    await remove(olderId, adminToken, 200)
    const remaining = await request(list, { token: adminToken })
    assert.equal(remaining.alertsPage, 1)
    assert.equal(remaining.alertsTotalPages, 1)
    assert.equal(remaining.alerts.length, 30)
    assert.ok(remaining.alerts.every((item) => item._id !== olderId))
    await remove(olderId, adminToken, 404)

    const recent = remaining.alerts.find((item) => item.email === studentEmail)
    await remove(recent._id, adminToken, 200)
    assert.deepEqual(await request('/admin/teacher-access/summary', { token: adminToken }), { pending: 1, blocked: 1 })
    assert.equal((await request('/auth/me', { token: studentToken })).student.email, studentEmail)
    await apply(studentEmail)
    assert.equal(await Teacher.countDocuments({ email: studentEmail }), 0)
    assert.deepEqual(await request('/admin/teacher-access/summary', { token: adminToken }), { pending: 1, blocked: 2 })
  })

  let teacherToken, otherToken, teacherId
  await t.test('admin approval enables immediate login with the original password', async () => {
    const original = await Teacher.findOne({ email: teacherEmail }).select('+passwordHash').lean()
    teacherId = String(original._id)
    assert.notEqual(original.passwordHash, password)
    assert.equal(await bcrypt.compare(password, original.passwordHash), true)
    await apply(teacherEmail, { details: { password: 'changed-password-123', university: 'Untrusted University' } })
    const unchanged = await Teacher.findById(teacherId).select('+passwordHash').lean()
    assert.equal(unchanged.passwordHash, original.passwordHash)
    assert.equal(unchanged.university, original.university)

    await review(teacherId)
    assert.equal((await Teacher.findById(teacherId)).status, 'active')
    const approved = await request('/admin/teacher-access?status=active', { token: adminToken })
    const entry = approved.requests.find((item) => item._id === teacherId)
    assert.equal(entry.email, teacherEmail)
    assert.equal(entry.departmentEmail, 'cs@example.invalid')
    assert.ok(entry.activatedAt)
    assert.equal('passwordHash' in entry, false)
    await login(teacherEmail, 401, 'changed-password-123')
    teacherToken = (await login(teacherEmail)).token
    assert.equal((await request('/teacher/me', { token: teacherToken })).teacher.email, teacherEmail)

    await apply(otherEmail)
    const other = await Teacher.findOne({ email: otherEmail })
    await review(other.id)
    otherToken = (await login(otherEmail)).token
  })

  await t.test('older pending requests can be completed with the updated form', async () => {
    for (const status of ['pending', 'invited']) {
      const email = status + '@example.invalid'
      const older = await Teacher.create({ fullName: 'Existing Applicant', email, institution: 'Previous University', status })
      const listing = await request('/admin/teacher-access', { token: adminToken })
      const entry = listing.requests.find((item) => item._id === older.id)
      assert.equal(entry.status, 'pending')
      assert.equal(entry.university, 'Previous University')
      assert.equal(entry.canApprove, false)
      await review(older.id, 'approve', 409)
      await apply(email, { details: { mobileNumber: '', hodEmail: '' } })
      const completed = await Teacher.findOne({ email })
      assert.equal(completed.id, older.id)
      assert.equal(completed.status, 'pending')
      assert.equal(completed.university, 'Test University')
      await review(older.id)
      await login(email)
    }
  })

  await t.test('approval rechecks whether the applicant email now belongs to a student', async () => {
    const email = 'late-student@example.invalid'
    await apply(email)
    const { id } = await Teacher.findOne({ email })
    await registerStudent(email)
    await review(id, 'approve', 409)
    await login(email, 401)
    const details = await request('/admin/teacher-access', { token: adminToken })
    assert.ok(details.alerts.some((item) => item.reason === 'student-email' && item.email === email))
  })

  let quizId, joinCode
  await t.test('teacher bank refills pages after selected questions are excluded', async () => {
    const subject = 'databases'
    const first = await request('/teacher/bank?subject=' + subject, { token: teacherToken })
    const next = await request('/teacher/bank?subject=' + subject + '&page=2', { token: teacherToken })
    const selected = first.questions.map(({ bankQuestionId }) => ({ bankQuestionId }))
    const excludedIds = new Set(selected.map((item) => item.bankQuestionId))
    selected[0] = { question: first.questions[0].question }
    const searchBank = (page, exclusions = selected) => request('/teacher/bank', {
      method: 'POST', body: { subject, page, selected: exclusions }, token: teacherToken,
    })

    const refilled = await searchBank(1)
    assert.equal(refilled.page, 1)
    assert.equal(refilled.questions.length, first.questions.length)
    assert.equal(refilled.questions[0].id, next.questions.find((item) => !excludedIds.has(item.bankQuestionId)).id)
    assert.ok(refilled.questions.every((item) => !excludedIds.has(item.bankQuestionId)))
    assert.ok(refilled.totalPages > 1 && refilled.totalPages < first.totalPages)

    const second = await searchBank(2)
    assert.equal(second.page, 2)
    assert.ok(second.questions.every((item) => !refilled.questions.some(({ id }) => id === item.id)))
    const last = await searchBank(first.totalPages)
    assert.equal(last.page, refilled.totalPages)
    assert.ok(last.questions.length > 0)

    const restored = await searchBank(1, selected.slice(1))
    assert.equal(restored.questions[0].id, first.questions[0].id)
  })

  await t.test('teacher bank includes questions from practice MongoDB and the NSCT source', async () => {
    const competencyId = 'computer-networks'
    const question = 'Which answer identifies the practice-only networking fixture?'
    await request('/questions', {
      method: 'POST', token: adminToken, expected: 201, body: {
        competencyId, question, correctAnswer: 'A',
        options: ['A', 'B', 'C', 'D'].map((id) => ({ id, text: `Choice ${id}` })),
      },
    })
    const practice = await request(`/questions/quiz?competencyId=${competencyId}&count=1`, { token: studentToken })
    assert.equal(practice.questions[0].question, question)

    const bank = await request(`/teacher/bank?subject=${competencyId}`, { token: teacherToken })
    assert.equal(bank.questions[0].question, question)
    assert.ok(bank.totalPages >= 30)
    const nsct = await request(`/teacher/bank?subject=${competencyId}&search=${encodeURIComponent('What is data communication?')}`, {
      token: teacherToken,
    })
    assert.ok(nsct.questions.some((item) => item.question.includes('[Direct] What is data communication?') && item.correctAnswer))
  })

  await t.test('NSCT questions with missing choices or answer keys can be reviewed in a draft', async () => {
    const db = await request('/teacher/bank?subject=databases&search=' + encodeURIComponent('A database is best described as'), { token: teacherToken })
    const noAnswer = db.questions.find((item) => !item.correctAnswer && item.options.every((option) => option.text))
    const programming = await request('/teacher/bank?subject=programming-cpp-java-python&search=' +
      encodeURIComponent('What does the continue statement do in a loop?'), { token: teacherToken })
    const missingOptions = programming.questions.find((item) => item.options.some((option) => !option.text))
    assert.ok(noAnswer)
    assert.ok(missingOptions)
    const body = { title: 'NSCT draft for review', questions: [noAnswer, missingOptions] }
    const { quiz } = await request('/teacher/quizzes', { method: 'POST', body, token: teacherToken, expected: 201 })
    const path = '/teacher/quizzes/' + quiz._id + '/publish'
    assert.equal(quiz.questions[0].correctAnswer, undefined)
    assert.equal(quiz.questions[1].options[3].text, '')
    await request(path, { method: 'POST', body, token: teacherToken, expected: 400 })

    const completed = {
      ...body,
      questions: [
        { ...noAnswer, correctAnswer: 'A' },
        { ...missingOptions, correctAnswer: 'B', options: missingOptions.options.map((option) => ({
          ...option, text: option.text || `Teacher-written choice ${option.id}`,
        })) },
      ],
    }
    const published = await request(path, { method: 'POST', body: completed, token: teacherToken })
    assert.equal(published.quiz.status, 'published')
  })

  await t.test('teacher drafts, question bank, publication, and ownership boundaries', async () => {
    const bank = await request('/teacher/bank?subject=databases&search=DBMS', { token: teacherToken })
    const bankQuestion = bank.questions[0]
    assert.ok(bankQuestion.correctAnswer)
    assert.match(bankQuestion.bankQuestionId, /^[a-f0-9]{64}$/)
    const custom = {
      competencyId: 'operating-systems', question: 'What is a process?',
      options: ['A', 'B', 'C', 'D'].map((id) => ({ id, text: 'Choice ' + id })),
      correctAnswer: 'B', explanation: 'This answer is server-only.',
    }
    const body = { title: 'Mixed subject quiz', questions: [bankQuestion, custom] }
    const { quiz } = await request('/teacher/quizzes', { method: 'POST', body, token: teacherToken, expected: 201 })
    assert.equal(quiz.status, 'draft')
    assert.equal(quiz.joinCode, undefined)
    quizId = quiz._id
    const path = '/teacher/quizzes/' + quizId
    const { quiz: savedDraft } = await request(path, { token: teacherToken })
    assert.equal(savedDraft.questions[0].bankQuestionId, bankQuestion.bankQuestionId)
    assert.equal(savedDraft.questions[1].bankQuestionId, undefined)
    await request(path, { token: otherToken, expected: 404 })
    await request(path + '/publish', { method: 'POST', body, token: otherToken, expected: 404 })
    const { quiz: published } = await request(path + '/publish', { method: 'POST', body, token: teacherToken })
    joinCode = published.joinCode
    assert.match(joinCode, /^[\w-]{16}$/)
    await request(path, { method: 'PUT', body, token: teacherToken, expected: 409 })
  })

  await t.test('drafts keep their selected question total and publish with exactly that many questions', async () => {
    const bank = await request('/teacher/bank?subject=databases', { token: teacherToken })
    const bankQuestion = bank.questions[0]
    const body = { title: 'Quiz with a selected total', questions: [bankQuestion] }
    const create = (questionCount, expected) => request('/teacher/quizzes', {
      method: 'POST', body: { ...body, questionCount }, token: teacherToken, expected,
    })

    await create(25, 400)
    const { quiz } = await create(30, 201)
    const path = '/teacher/quizzes/' + quiz._id
    assert.equal((await request(path, { token: teacherToken })).quiz.questionCount, 30)
    const publish = (draft, expected) => request(path + '/publish', {
      method: 'POST', body: draft, token: teacherToken, expected,
    })
    await publish({ ...body, questionCount: 30 }, 400)
    await publish(body, 400)

    const questions = Array.from({ length: 100 }, (_, index) => ({
      ...bankQuestion, question: `${index + 1}. ${bankQuestion.question}`,
    }))
    const save = (draft, expected) => request(path, {
      method: 'PUT', body: draft, token: teacherToken, expected,
    })
    await save({ ...body, questionCount: 20, questions: questions.slice(0, 21) }, 400)
    const { quiz: revised } = await save({ ...body, questionCount: 50, questions: questions.slice(0, 35) }, 200)
    assert.equal(revised.questionCount, 50)
    assert.equal(revised.questions.length, 35)

    const { quiz: published } = await publish({ ...body, questionCount: 100, questions }, 200)
    assert.equal(published.questionCount, 100)
    const opened = await request('/teacher-quizzes/' + published.joinCode, { token: studentToken })
    assert.equal(opened.quiz.questions.length, 100)
  })

  await t.test('teachers can enable, change, or turn off a per-question timer', async () => {
    const bank = await request('/teacher/bank?subject=databases', { token: teacherToken })
    const body = { title: 'Quiz timer settings', questions: [bank.questions[0]] }
    const create = (secondsPerQuestion, expected) => request('/teacher/quizzes', {
      method: 'POST', body: { ...body, secondsPerQuestion }, token: teacherToken, expected,
    })

    await create(45, 400)
    await create('30', 400)
    const { quiz } = await create(30, 201)
    const path = '/teacher/quizzes/' + quiz._id
    assert.equal((await request(path, { token: teacherToken })).quiz.secondsPerQuestion, 30)

    for (const secondsPerQuestion of [60, 90, 120, null, 40]) {
      const { quiz: saved } = await request(path, {
        method: 'PUT', body: { ...body, secondsPerQuestion }, token: teacherToken,
      })
      assert.equal(saved.secondsPerQuestion, secondsPerQuestion)
    }

    const { quiz: published } = await request(path + '/publish', { method: 'POST', body, token: teacherToken })
    const opened = await request('/teacher-quizzes/' + published.joinCode, { token: studentToken })
    assert.equal(opened.quiz.secondsPerQuestion, 40)
  })

  await t.test('students receive no answer keys and get one immutable server score', async () => {
    const path = '/teacher-quizzes/' + joinCode
    await request(path, { expected: 401 })
    const opened = await request(path, { token: studentToken })
    assert.equal(opened.quiz.questions.length, 2)
    assert.equal(opened.quiz.secondsPerQuestion, null)
    assert.equal(opened.result, null)
    assert.ok(opened.quiz.questions.every((item) => !('correctAnswer' in item) && !('explanation' in item)))
    await request(path + '/submit', { method: 'POST', body: { answers: ['X', 'B'] }, token: studentToken, expected: 400 })
    const submit = (answers) => request(path + '/submit', { method: 'POST', body: { answers }, token: studentToken })
    const [first, retry] = await Promise.all([submit([null, 'B']), submit([null, 'B'])])
    assert.deepEqual(first.result, retry.result)
    assert.equal(first.result.correct, 1)
    assert.equal(first.result.percentage, 50)
    assert.deepEqual((await submit([null, 'A'])).result, first.result)
    assert.equal(await TeacherQuizAttempt.countDocuments({ quizId }), 1)
    assert.deepEqual((await request(path, { token: studentToken })).result, first.result)
    const resultsPath = '/teacher/quizzes/' + quizId + '/results'
    await request(resultsPath, { token: otherToken, expected: 404 })
    const results = await request(resultsPath, { token: teacherToken })
    assert.equal(results.results[0].studentName, 'Test Student')
    assert.equal(results.results[0].correct, 1)
  })

  await t.test('quiz results show the latest 100 students and group tied highlights', async () => {
    const quiz = await TeacherQuiz.create({
      teacherId, title: 'Performance highlights', status: 'published', questionCount: 20,
    })
    const path = '/teacher/quizzes/' + quiz._id + '/results'
    const getResults = (page = 1) => request(path + '?page=' + page, { token: teacherToken })
    await request(path, { token: otherToken, expected: 404 })
    assert.deepEqual((await getResults()).summary, {
      studentCount: 0, totalStudentCount: 0, averagePercentage: null, best: [], closestToAverage: [], lowest: [],
    })

    const scores = [20, 0, 9, 11, 10, 18, 18, 12, 12, 12, 6, 6, ...Array(46).fill(10), ...Array(47).fill(14)]
    const students = await Student.insertMany(scores.map((_, index) => ({
      fullName: 'Highlight Student ' + (index + 1),
      email: 'highlight-' + index + '@example.invalid',
      university: 'Test University',
      passwordHash: 'fixture-only',
    })))
    const attempts = students.map(({ _id }, index) => ({
      _id: quiz._id + ':' + _id,
      quizId: quiz._id,
      studentId: _id,
      correct: scores[index],
      total: 20,
      submittedAt: new Date(Date.UTC(2026, 0, index + 1)),
    }))
    await TeacherQuizAttempt.create(attempts[0])
    const single = (await getResults()).summary
    assert.deepEqual(single.best.map(({ studentName }) => studentName), ['Highlight Student 1'])
    assert.deepEqual(single.closestToAverage, [])
    assert.deepEqual(single.lowest, [])

    await TeacherQuizAttempt.create(attempts[1])
    const pair = (await getResults()).summary
    assert.equal(pair.averagePercentage, 50)
    assert.deepEqual(pair.closestToAverage, [])
    assert.deepEqual(pair.lowest.map(({ studentName }) => studentName), ['Highlight Student 2'])

    await TeacherQuizAttempt.insertMany(attempts.slice(2, 4))
    const evenlySpaced = (await getResults()).summary
    assert.deepEqual(evenlySpaced.closestToAverage.map(({ percentage }) => percentage), [55, 45])

    await TeacherQuizAttempt.insertMany(attempts.slice(4))
    const pages = await Promise.all([1, 2, 3, 4].map(getResults))
    const { studentCount, totalStudentCount, averagePercentage, best, closestToAverage, lowest } = pages[0].summary
    for (const resultPage of pages) {
      assert.equal(resultPage.results.length, 25)
      assert.equal(resultPage.totalPages, 4)
      assert.deepEqual(resultPage.summary, pages[0].summary)
    }
    assert.deepEqual((await getResults(5)).results, pages[3].results)
    assert.equal(studentCount, 100)
    assert.equal(totalStudentCount, 105)
    assert.equal(averagePercentage, 60.1)
    assert.deepEqual(pages.flatMap(({ results }) => results.map(({ id }) => id)), attempts.slice(5).reverse().map(({ _id }) => _id))
    assert.deepEqual(best.map(({ studentName }) => studentName), ['Highlight Student 7', 'Highlight Student 6'])
    assert.deepEqual(closestToAverage.map(({ studentName }) => studentName), ['Highlight Student 10', 'Highlight Student 9', 'Highlight Student 8'])
    assert.deepEqual(lowest.map(({ studentName }) => studentName), ['Highlight Student 12', 'Highlight Student 11'])
    assert.deepEqual(best.map(({ percentage }) => percentage), [90, 90])
    assert.deepEqual(lowest.map(({ percentage }) => percentage), [30, 30])

    await TeacherQuizAttempt.updateMany({ quizId: quiz._id }, { correct: 10 })
    const tied = (await getResults()).summary
    assert.equal(tied.best.length, 100)
    assert.equal(tied.averagePercentage, 50)
    assert.deepEqual(tied.closestToAverage, [])
    assert.deepEqual(tied.lowest, [])
  })

  await t.test('only the owner can remove a quiz and its student link stops working', async () => {
    const { quiz: draft } = await request('/teacher/quizzes', {
      method: 'POST', token: teacherToken, expected: 201, body: { title: 'Draft to remove', questions: [] },
    })
    const draftPath = '/teacher/quizzes/' + draft._id
    const publishedPath = '/teacher/quizzes/' + quizId
    const remove = (path, token, expected = 200) => request(path, { method: 'DELETE', token, expected })
    await remove(draftPath, undefined, 401)
    await remove(draftPath, otherToken, 404)
    await remove(publishedPath, otherToken, 404)

    await remove(draftPath, teacherToken)
    await remove(draftPath, teacherToken)
    await request(draftPath, { token: teacherToken, expected: 404 })
    await request(draftPath, { method: 'PUT', token: teacherToken, expected: 404, body: { title: draft.title, questions: [] } })
    await remove(publishedPath, teacherToken)
    await request(publishedPath + '/results', { token: teacherToken, expected: 404 })

    const list = await request('/teacher/quizzes?page=10000', { token: teacherToken })
    assert.equal(list.page, list.totalPages)
    assert.ok(list.quizzes.every((quiz) => quiz._id !== draft._id && quiz._id !== quizId))
    const studentPath = '/teacher-quizzes/' + joinCode
    await request(studentPath, { token: studentToken, expected: 404 })
    await request(studentPath + '/submit', { method: 'POST', token: studentToken, expected: 404, body: { answers: ['A', 'B'] } })
    assert.equal(await TeacherQuizAttempt.countDocuments({ quizId }), 1)
  })

  await t.test('rejection and revocation block access, with rate limits on repeated applications', async () => {
    await review(teacherId, 'revoke')
    await request('/teacher/me', { token: teacherToken, expected: 403 })
    await request('/teacher/quizzes', { token: teacherToken, expected: 403 })
    await login(teacherEmail, 401)
    const approved = await request('/admin/teacher-access?status=active', { token: adminToken })
    assert.ok(approved.requests.every((item) => item._id !== teacherId))
    const removed = await request('/admin/teacher-access?status=revoked', { token: adminToken })
    const entry = removed.requests.find((item) => item._id === teacherId)
    assert.equal(entry.email, teacherEmail)
    assert.ok(entry.reviewedAt)
    const email = 'repeated@example.invalid'
    for (let attempt = 0; attempt < 4; attempt += 1) await apply(email)
    await apply(email, { expected: 429 })
    assert.equal(await Teacher.countDocuments({ email }), 1)
    const { id } = await Teacher.findOne({ email })
    await review(id, 'reject')
    assert.equal((await Teacher.findById(id).select('+passwordHash')).passwordHash, undefined)
    await login(email, 401)
    const deleted = await request('/admin/students/' + student._id, { method: 'DELETE', token: adminToken })
    assert.equal(deleted.deletedAttempts, 1)
    assert.equal(await TeacherQuizAttempt.countDocuments({ quizId }), 0)
  })
})
