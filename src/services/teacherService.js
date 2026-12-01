import axios from 'axios'
import { getStoredAdminToken } from './adminService'
import { getStoredToken } from './studentService'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(/\/+$/, '')
const TEACHER_TOKEN_KEY = 'cs_prep_teacher_token'

export function getTeacherToken() {
  return sessionStorage.getItem(TEACHER_TOKEN_KEY)
}

export function setTeacherToken(token) {
  sessionStorage.setItem(TEACHER_TOKEN_KEY, token)
}

export function removeTeacherToken() {
  sessionStorage.removeItem(TEACHER_TOKEN_KEY)
}

async function request(path, { token, method = 'GET', data, params, signal } = {}) {
  try {
    const response = await axios({
      url: `${API_BASE_URL}${path}`, method, data, params, signal, timeout: 20000,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    return response.data
  } catch (error) {
    const message = error.response?.data?.error || 'Unable to reach the server. Please try again.'
    throw Object.assign(new Error(message), { status: error.response?.status })
  }
}

export function requestTeacherAccess(data) {
  return request('/api/teacher/access-requests', { method: 'POST', data, token: getStoredToken() })
}

export function teacherRequest(path, options) {
  return request(`/api/teacher${path}`, { token: getTeacherToken(), ...options })
}

export function adminTeacherRequest(path, options) {
  return request(`/api/admin/teacher-access${path}`, { token: getStoredAdminToken(), ...options })
}

export function studentTeacherQuizRequest(code, options) {
  const path = `/api/teacher-quizzes/${encodeURIComponent(code)}`
  return request(options?.method === 'POST' ? `${path}/submit` : path, { token: getStoredToken(), ...options })
}
