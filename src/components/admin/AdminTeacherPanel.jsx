import { useEffect, useState } from 'react'
import { adminTeacherRequest } from '../../services/teacherService'
import PageControls from '../teacher/PageControls'
import { buttonClass, errorClass, inputClass, labelClass, panelClass, secondaryButtonClass, successClass } from '../teacher/teacherStyles'

const STATUSES = ['pending', 'active', 'rejected', 'revoked']

export default function AdminTeacherPanel({ refreshKey, onChanged }) {
  const [status, setStatus] = useState('pending')
  const [page, setPage] = useState(1)
  const [data, setData] = useState(null)
  const [refresh, setRefresh] = useState(0)
  const [pending, setPending] = useState(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    adminTeacherRequest('', { params: { status, page }, signal: controller.signal })
      .then((result) => {
        if (!controller.signal.aborted) setData(result)
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message)
      })
    return () => controller.abort()
  }, [status, page, refresh, refreshKey])

  function changePage(nextPage) {
    setData(null)
    setError('')
    setPage(nextPage)
  }

  async function runAction(request, action) {
    if (action !== 'approve' && !window.confirm(`${action === 'reject' ? 'Reject this access request from' : 'Revoke teacher access for'} ${request.email}?`)) return

    setPending(request._id)
    setError('')
    setMessage('')
    try {
      const result = await adminTeacherRequest(`/${request._id}`, {
        method: 'PATCH', data: { action },
      })
      setMessage(result.message)
      changePage(1)
      setRefresh((value) => value + 1)
      onChanged()
    } catch (err) {
      setError(err.message)
      setRefresh((value) => value + 1)
      onChanged()
    } finally {
      setPending(null)
    }
  }

  return (
    <div className="space-y-5">
      {message && <p role="status" className={successClass}>{message}</p>}
      {error && <p role="alert" className={errorClass}>{error}</p>}
      <section className={`${panelClass} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-ulm-dark">Teacher Access Requests</h2>
          <label className={`${labelClass} flex items-center gap-2 space-y-0`}>
            Status
            <select value={status} className={`${inputClass} capitalize`} onChange={(event) => {
              changePage(1)
              setStatus(event.target.value)
            }}>
              {STATUSES.map((value) => <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>)}
            </select>
          </label>
        </div>
        {status === 'pending' && <p className="text-sm text-gray-600">Confirm that the applicant teaches in the university’s CS department before approving.</p>}
        {!data && !error && <p role="status" className="text-sm text-gray-600">Loading requests…</p>}
        {data?.requests.length === 0 && <p className="text-sm text-gray-600">No {status} requests.</p>}
        {data && (
          <>
            <ul className="divide-y divide-ulm-lavender">
              {data.requests.map((request) => (
                <li key={request._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-semibold text-ulm-dark">{request.fullName}</p>
                    <dl className="mt-1 space-y-0.5 text-sm text-gray-700">
                      <div className="flex flex-wrap gap-x-1"><dt className="font-medium">University</dt><dd className="break-words">{request.university}</dd></div>
                      <div className="flex flex-wrap gap-x-1"><dt className="font-medium">University email</dt><dd className="break-all">{request.email}</dd></div>
                      {request.departmentEmail && <div className="flex flex-wrap gap-x-1"><dt className="font-medium">CS department email</dt><dd className="break-all">{request.departmentEmail}</dd></div>}
                      {request.mobileNumber && <div className="flex flex-wrap gap-x-1"><dt className="font-medium">Mobile</dt><dd>{request.mobileNumber}</dd></div>}
                      {request.hodEmail && <div className="flex flex-wrap gap-x-1"><dt className="font-medium">HOD email</dt><dd className="break-all">{request.hodEmail}</dd></div>}
                    </dl>
                    {request.createdAt && <p className="text-xs text-gray-600">Requested {new Date(request.createdAt).toLocaleString()}</p>}
                    {request.status === 'pending' && !request.canApprove && <p className="mt-1 text-sm text-amber-800">Ask the applicant to submit the updated form with their contact details and password.</p>}
                  </div>
                  {request.status === 'pending' && (
                    <div className="flex flex-wrap gap-2">
                      <button type="button" className={buttonClass} disabled={pending !== null || !request.canApprove} onClick={() => runAction(request, 'approve')}>
                        {pending === request._id ? 'Processing…' : 'Approve'}
                      </button>
                      <button type="button" className={secondaryButtonClass} disabled={pending !== null} onClick={() => runAction(request, 'reject')}>Reject</button>
                    </div>
                  )}
                  {request.status === 'active' && (
                    <button type="button" className={secondaryButtonClass} disabled={pending !== null} onClick={() => runAction(request, 'revoke')}>Revoke access</button>
                  )}
                </li>
              ))}
            </ul>
            <PageControls page={page} totalPages={data.totalPages} onChange={changePage} disabled={pending !== null} />
          </>
        )}
      </section>
      <section className={`${panelClass} space-y-3`}>
        <h2 className="text-lg font-bold text-ulm-dark">Blocked Student Requests</h2>
        {data?.alerts.length === 0 && <p className="text-sm text-gray-600">No blocked requests recorded.</p>}
        <ul className="divide-y divide-ulm-lavender">
          {data?.alerts.map((alert) => (
            <li key={alert._id} className="grid gap-1 py-3 text-sm sm:grid-cols-[1fr_auto]">
              <div className="min-w-0">
                <p className="break-all font-semibold text-ulm-dark">{alert.email}</p>
                <p className="text-red-800">{alert.reason === 'student-session' ? 'Submitted from a signed-in student account' : 'Submitted email matches a student account'}</p>
                {alert.studentId?.fullName && <p className="break-words text-gray-600">{alert.studentId.fullName} ({alert.studentId.email})</p>}
              </div>
              <time dateTime={alert.createdAt} className="text-xs text-gray-600">{new Date(alert.createdAt).toLocaleString()}</time>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
