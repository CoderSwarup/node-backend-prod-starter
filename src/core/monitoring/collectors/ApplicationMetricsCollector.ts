import { BaseMetricsCollector } from '../BaseMetricsCollector.js'
import { metricsService } from '../MetricsService.js'
import { AppLogger } from '../../logging/logger.js'
import { MetricType } from '../types.js'
import { Counter } from 'prom-client'

/**
 * ApplicationMetricsCollector - Collects application-level business metrics
 * Tracks module health, business events, and custom application metrics
 */
export class ApplicationMetricsCollector extends BaseMetricsCollector {
  private moduleHealthMetric!: Counter<string>
  private businessEventMetric!: Counter<string>

  constructor() {
    super({
      name: 'ApplicationMetricsCollector',
      enabled: true,
      interval: 15000 // Collect every 15 seconds
    })
  }

  protected async initialize(): Promise<void> {
    AppLogger.info('📊 Initializing ApplicationMetricsCollector...')

    // Register custom application metrics
    this.moduleHealthMetric = metricsService.registerMetric({
      name: 'module_health_checks_total',
      help: 'Total number of module health checks',
      type: MetricType.COUNTER,
      labelNames: ['module', 'status']
    }) as Counter<string>

    this.businessEventMetric = metricsService.registerMetric({
      name: 'business_events_total',
      help: 'Total number of business events',
      type: MetricType.COUNTER,
      labelNames: ['event_type', 'status']
    }) as Counter<string>

    // Register additional custom metrics for common use cases
    this.registerCommonMetrics()
  }

  protected async collect(): Promise<void> {
    try {
      // Collect application-specific metrics
      // This can be extended based on business requirements
      // Example: Collect module health (if modules expose health check methods)
      // await this.collectModuleHealth();
    } catch (error) {
      AppLogger.error('❌ Error collecting application metrics', {
        error: error instanceof Error ? error.message : String(error)
      })
    }
  }

  protected async cleanup(): Promise<void> {
    AppLogger.info('🧹 Cleaning up ApplicationMetricsCollector...')
    // No cleanup needed
  }

  /**
   * Register common application metrics
   */
  private registerCommonMetrics(): void {
    // User activity metrics
    metricsService.registerMetric({
      name: 'user_registrations_total',
      help: 'Total number of user registrations',
      type: MetricType.COUNTER,
      labelNames: ['provider', 'plan']
    })

    metricsService.registerMetric({
      name: 'user_logins_total',
      help: 'Total number of user logins',
      type: MetricType.COUNTER,
      labelNames: ['provider', 'success']
    })

    metricsService.registerMetric({
      name: 'user_sessions_active',
      help: 'Number of active user sessions',
      type: MetricType.GAUGE,
      labelNames: ['type']
    })

    // API endpoint metrics (beyond HTTP metrics)
    metricsService.registerMetric({
      name: 'api_endpoint_calls_total',
      help: 'Total number of API endpoint calls',
      type: MetricType.COUNTER,
      labelNames: ['endpoint', 'method', 'version']
    })

    metricsService.registerMetric({
      name: 'api_rate_limit_hits_total',
      help: 'Total number of rate limit hits',
      type: MetricType.COUNTER,
      labelNames: ['endpoint', 'user_type']
    })

    // Background job metrics
    metricsService.registerMetric({
      name: 'background_jobs_total',
      help: 'Total number of background jobs executed',
      type: MetricType.COUNTER,
      labelNames: ['job_type', 'status']
    })

    metricsService.registerMetric({
      name: 'background_job_duration_seconds',
      help: 'Duration of background jobs in seconds',
      type: MetricType.HISTOGRAM,
      labelNames: ['job_type'],
      buckets: [0.1, 0.5, 1, 2, 5, 10, 30, 60, 120, 300]
    })

    // Cache metrics
    metricsService.registerMetric({
      name: 'cache_hits_total',
      help: 'Total number of cache hits',
      type: MetricType.COUNTER,
      labelNames: ['cache_type']
    })

    metricsService.registerMetric({
      name: 'cache_misses_total',
      help: 'Total number of cache misses',
      type: MetricType.COUNTER,
      labelNames: ['cache_type']
    })

    // Email metrics
    metricsService.registerMetric({
      name: 'emails_sent_total',
      help: 'Total number of emails sent',
      type: MetricType.COUNTER,
      labelNames: ['template', 'status']
    })

    // File upload metrics
    metricsService.registerMetric({
      name: 'file_uploads_total',
      help: 'Total number of file uploads',
      type: MetricType.COUNTER,
      labelNames: ['file_type', 'status']
    })

    metricsService.registerMetric({
      name: 'file_upload_size_bytes',
      help: 'Size of uploaded files in bytes',
      type: MetricType.HISTOGRAM,
      labelNames: ['file_type'],
      buckets: [1024, 10240, 102400, 1048576, 10485760, 104857600] // 1KB to 100MB
    })

    // Module-specific metrics
    metricsService.registerMetric({
      name: 'module_operation_duration_seconds',
      help: 'Duration of module-specific operations in seconds',
      type: MetricType.HISTOGRAM,
      labelNames: ['module', 'operation'],
      buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1, 2, 5]
    })

    AppLogger.info('✅ Common application metrics registered')
  }

  /**
   * Track module health check
   */
  public trackModuleHealth(moduleName: string, status: 'healthy' | 'unhealthy'): void {
    this.moduleHealthMetric.inc({ module: moduleName, status })
  }

  /**
   * Track business event
   */
  public trackBusinessEvent(eventType: string, status: 'success' | 'failure'): void {
    this.businessEventMetric.inc({ event_type: eventType, status })
  }
}

/**
 * Utility functions for tracking common business metrics
 * These can be imported and used anywhere in the application
 */
export class MetricsTracker {
  /**
   * Track user registration
   */
  static trackUserRegistration(provider: string, plan: string): void {
    metricsService.incrementCounter('user_registrations_total', { provider, plan })
  }

  /**
   * Track user login
   */
  static trackUserLogin(provider: string, success: boolean): void {
    metricsService.incrementCounter('user_logins_total', {
      provider,
      success: success ? 'true' : 'false'
    })
  }

  /**
   * Track active user sessions
   */
  static setActiveSessions(count: number, type: string = 'http'): void {
    metricsService.setGauge('user_sessions_active', count, { type })
  }

  /**
   * Track API endpoint call
   */
  static trackAPICall(endpoint: string, method: string, version: string = 'v1'): void {
    metricsService.incrementCounter('api_endpoint_calls_total', {
      endpoint,
      method,
      version
    })
  }

  /**
   * Track rate limit hit
   */
  static trackRateLimitHit(endpoint: string, userType: string = 'anonymous'): void {
    metricsService.incrementCounter('api_rate_limit_hits_total', {
      endpoint,
      user_type: userType
    })
  }

  /**
   * Track background job execution
   */
  static trackBackgroundJob(jobType: string, status: 'success' | 'failure', duration?: number): void {
    metricsService.incrementCounter('background_jobs_total', {
      job_type: jobType,
      status
    })

    if (duration !== undefined) {
      metricsService.observeHistogram('background_job_duration_seconds', duration, {
        job_type: jobType
      })
    }
  }

  /**
   * Start timer for background job
   */
  static startBackgroundJobTimer(jobType: string) {
    const timer = metricsService.startTimer('background_job_duration_seconds')
    return (labels?: Record<string, string>) => timer({ job_type: jobType, ...labels })
  }

  /**
   * Track cache hit
   */
  static trackCacheHit(cacheType: string): void {
    metricsService.incrementCounter('cache_hits_total', { cache_type: cacheType })
  }

  /**
   * Track cache miss
   */
  static trackCacheMiss(cacheType: string): void {
    metricsService.incrementCounter('cache_misses_total', { cache_type: cacheType })
  }

  /**
   * Track email sent
   */
  static trackEmailSent(template: string, status: 'success' | 'failure'): void {
    metricsService.incrementCounter('emails_sent_total', { template, status })
  }

  /**
   * Track file upload
   */
  static trackFileUpload(fileType: string, status: 'success' | 'failure', size?: number): void {
    metricsService.incrementCounter('file_uploads_total', {
      file_type: fileType,
      status
    })

    if (size !== undefined) {
      metricsService.observeHistogram('file_upload_size_bytes', size, {
        file_type: fileType
      })
    }
  }
}
