/**
 * Axios HTTP client configuration
 *
 * This module creates a configured Axios instance for all API calls.
 * The base URL points to the FastAPI backend running on localhost:8000.
 */

import axios from 'axios'

/**
 * Base API URL
 * In production, this would come from environment variables
 */
const API_BASE_URL = 'http://localhost:8000'

/**
 * Configured Axios instance
 *
 * Usage:
 *   import { apiClient } from './client'
 *   const response = await apiClient.get('/api/datasets')
 */
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 second timeout
})

/**
 * Request interceptor
 * Add any auth tokens, logging, etc. here in the future
 */
apiClient.interceptors.request.use(
  (config) => {
    // Future: Add auth token to headers
    // config.headers.Authorization = `Bearer ${token}`
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

/**
 * Response interceptor
 * Handle errors, transform responses, etc.
 */
apiClient.interceptors.response.use(
  (response) => {
    return response
  },
  (error) => {
    // Future: Add error logging, toast notifications, etc.
    return Promise.reject(error)
  }
)
