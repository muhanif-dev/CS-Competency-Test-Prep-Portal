const STUDENT_TOKEN_KEY = 'cs_prep_student_token'

export function getStoredToken() {
  return localStorage.getItem(STUDENT_TOKEN_KEY)
}

export function setStoredToken(token) {
  localStorage.setItem(STUDENT_TOKEN_KEY, token)
}

export function removeStoredToken() {
  localStorage.removeItem(STUDENT_TOKEN_KEY)
}
