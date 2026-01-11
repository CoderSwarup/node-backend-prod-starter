import { Request, Response, NextFunction } from 'express'
import { metricsService } from '../core/monitoring/MetricsService.js'
import { __CONFIG__ } from '../core/config/index.js'

/**
 * Express middleware for collecting HTTP metrics
 * Tracks request duration, status codes, and response sizes
 */
export function metricsMiddleware() {
  return (req: Request, res: Response, next: NextFunction) => {
    const start = Date.now()
    const method = req.method

    // Listen for response finish to record metrics
    res.on('finish', () => {
      const duration = (Date.now() - start) / 1000 // Convert to seconds
      const statusCode = res.statusCode
      const statusClass = `${Math.floor(statusCode / 100)}xx`

      // Normalize path for metrics (prevent high cardinality)
      // Replace IDs and specific values with placeholders
      const route = normalizePath(req.route?.path || req.path || 'unknown')

      const labels = {
        method,
        route,
        status_code: statusCode.toString(),
        status_class: statusClass
      }

      // Record request duration
      metricsService.httpRequestDuration.observe(labels, duration)

      // Increment total requests counter
      metricsService.httpRequestsTotal.inc(labels)

      // Record response size if available
      const contentLength = res.get('Content-Length')
      if (contentLength) {
        metricsService.httpResponseSize.observe({ method, route, status_code: labels.status_code }, parseInt(contentLength, 10))
      }

      // Track errors (4xx and 5xx)
      if (statusCode >= 400) {
        metricsService.httpErrorsTotal.inc({
          method,
          route,
          status_code: labels.status_code,
          error_type: statusCode >= 500 ? 'server_error' : 'client_error'
        })
      }
    })

    next()
  }
}

/**
 * Normalize path for metrics to avoid high cardinality
 * Examples:
 * /users/123 -> /users/:id
 * /posts/abc-123/comments -> /posts/:id/comments
 */
function normalizePath(path: string): string {
  if (!path || path === '/') return '/'

  return (
    path
      .split('?')[0] // Remove query params
      .replace(/\/+/g, '/') // Remove double slashes
      .replace(/\/$/, '') // Remove trailing slash
      // Replace UUIDs
      .replace(/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/g, ':uuid')
      // Replace numeric IDs (long ones)
      .replace(/\d{4,}/g, ':id')
      // Replace common ID patterns in routes if they aren't already parameters
      // This is a safety net; req.route.path is usually already parameterized
      .replace(/\/(?:[^\/]*[0-9]{2,}[^\/]*)\//g, '/:id/') || '/'
  )
}
