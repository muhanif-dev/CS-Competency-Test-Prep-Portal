import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import PageHero from '../components/PageHero'
import PasswordInput from '../components/PasswordInput'
import { buttonClass, errorClass, inputClass, labelClass, panelClass } from '../components/teacher/teacherStyles'
import { getTeacherToken, setTeacherToken, teacherRequest } from '../services/teacherService'

export default function TeacherLogin() {
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const navigate = useNavigate()

  async function submit(event) {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(event.currentTarget))
    setPending(true)
    setError('')
    try {
      const { token } = await teacherRequest('/login', { method: 'POST', data })
      setTeacherToken(token)
      navigate('/teacher/dashboard', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setPending(false)
    }
  }

  if (getTeacherToken()) return <Navigate to="/teacher/dashboard" replace />

  return (
    <>
      <PageHero title="Teacher Sign-In" />
      <section className="mx-auto max-w-lg space-y-4 px-4 py-8 sm:px-6 sm:py-12">
        <form className={`${panelClass} space-y-4`} onSubmit={submit}>
          <label className={labelClass}>
            Your university email
            <input name="email" type="email" autoComplete="username" maxLength={254} required className={inputClass} />
          </label>
          <div className={labelClass}>
            <label htmlFor="teacher-login-password" className="block">Password</label>
            <PasswordInput id="teacher-login-password" name="password" autoComplete="current-password" required className={inputClass} />
          </div>
          {error && <p role="alert" className={errorClass}>{error}</p>}
          <button type="submit" disabled={pending} className={`${buttonClass} w-full`}>
            {pending ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <p className="text-center text-sm text-gray-600">
          <Link to="/teacher/request" className="font-semibold text-ulm-purple hover:underline">Request teacher access</Link>
        </p>
      </section>
    </>
  )
}
