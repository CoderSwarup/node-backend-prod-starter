/**
 * Test constants for the backend API
 */

// Base URL for the API - can be overridden by environment variable
export const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:8000'

// API Version prefix
export const API_VERSION = process.env.API_VERSION || 'v1'

// Full API URL
export const FULL_API_URL = `${API_BASE_URL}/${API_VERSION}`
