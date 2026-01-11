import { test, describe } from 'node:test'
import assert from 'node:assert'
import { HTTPStatusCode } from '../src/types/HTTPStatusCode.js'
import { API_BASE_URL } from './test-constant.js'

describe('Application Health Check', () => {
  test('GET /health should return 200 and healthy status', async () => {
    const response = await fetch(`${API_BASE_URL}/health`)

    assert.strictEqual(response.status, HTTPStatusCode.OK)

    const data = await response.json()
    assert.strictEqual(data.status, 'healthy')
  })
})
