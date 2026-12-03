import { useState } from 'react'
import { Link } from 'react-router-dom'
import PageHero from '../components/PageHero'
import PasswordInput from '../components/PasswordInput'
import { buttonClass, errorClass, inputClass, labelClass, panelClass, successClass } from '../components/teacher/teacherStyles'
import { requestTeacherAccess } from '../services/teacherService'

export default function TeacherAccess() {
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(event.currentTarget))
    setPending(true)
    setError('')
    try {
      const result = await requestTeacherAccess(data)
      setMessage(result.message)
    } catch (err) {
      setError(err.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <PageHero title="Request Teacher Access" subtitle="For Computer Science faculty. An administrator reviews each request." />
      <section className="mx-auto max-w-2xl space-y-4 px-4 py-8 sm:px-6 sm:py-12">
        <div className="space-y-2 text-sm leading-relaxed text-gray-700">
          <h2 className="text-lg font-semibold text-ulm-dark">Who Can Apply</h2>
          <p>Computer Science faculty at a university can apply using their university email and official CS department email. An administrator verifies the request before enabling teacher sign-in.</p>
          <p>After approval, you can build a quiz from the question bank, set the question count and optional timer, and share the quiz link with students.</p>
        </div>
        {message ? (
          <p role="status" className={successClass}>{message}</p>
        ) : (
          <form className={`${panelClass} space-y-4`} onSubmit={submit}>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className={labelClass}>
                Full name
                <input name="fullName" autoComplete="name" minLength={2} maxLength={100} required className={inputClass} />
              </label>
              <label className={labelClass}>
                University
                <input name="university" autoComplete="organization" minLength={2} maxLength={150} required className={inputClass} />
              </label>
              <label className={labelClass}>
                Your university email
                <input name="email" type="email" autoComplete="username" maxLength={254} required className={inputClass} />
              </label>
              <label className={labelClass}>
                Your mobile number (optional)
                <input name="mobileNumber" type="tel" autoComplete="tel" maxLength={24} className={inputClass} />
              </label>
              <label className={labelClass}>
                Official CS department email (required)
                <input name="departmentEmail" type="email" maxLength={254} required className={inputClass} />
              </label>
              <label className={labelClass}>
                CS Head of Department email (optional)
                <input name="hodEmail" type="email" maxLength={254} className={inputClass} />
              </label>
              <div className={`${labelClass} sm:col-span-2`}>
                <label htmlFor="teacher-request-password" className="block">Password</label>
                <PasswordInput id="teacher-request-password" name="password" autoComplete="new-password" minLength={8} maxLength={72}
                  required className={inputClass} aria-describedby="teacher-request-password-hint" />
                <span id="teacher-request-password-hint" className="block text-xs font-normal text-gray-600">Use at least 8 characters. Sign in with this password after approval.</span>
              </div>
            </div>
            {error && <p role="alert" className={errorClass}>{error}</p>}
            <button type="submit" disabled={pending} className={`${buttonClass} w-full`}>
              {pending ? 'Submitting…' : 'Submit request'}
            </button>
          </form>
        )}
        <p className="text-center text-sm text-gray-600">
          Already approved? <Link to="/teacher/login" className="font-semibold text-ulm-purple hover:underline">Teacher sign-in</Link>
        </p>
      </section>
    </>
  )
}
