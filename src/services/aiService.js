import axios from 'axios'
import { getStoredToken } from './studentService'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'

export async function generateQuiz(settings) {
  try {
    const token = getStoredToken()
    const response = await axios.post(`${API_BASE_URL}/api/questions/ai`, settings, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      timeout: 120000,
    })
    return response.data
  } catch (error) {
    throw new Error(
      error.response?.data?.error || 'Unable to generate a quiz. Please try again.',
    )
  }
}
