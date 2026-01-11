import { Registry, Counter, Gauge, Histogram, Summary, collectDefaultMetrics } from 'prom-client'
import { AppLogger } from '../logging/logger.js'
import { MetricType, MetricConfig, Labels, TimerFunction, MetricsServiceConfig } from './types.js'
import { BaseMetricsCollector } from './BaseMetricsCollector.js'
import { __CONFIG__ } from '../config/index.js'

/**
 * MetricsService - Singleton class for managing Prometheus metrics
 * Follows the same singleton pattern as AppLogger
 */
export class MetricsService {
  private static instance: MetricsService
  private registry: Registry
  private metrics: Map<string, Counter | Gauge | Histogram | Summary> = new Map()
  private collectors: Map<string, BaseMetricsCollector> = new Map()
  private config: MetricsServiceConfig

  // Core HTTP Metrics
  public httpRequestDuration!: Histogram<string>
  public httpRequestsTotal!: Counter<string>
  public httpResponseSize!: Histogram<string>
  public httpErrorsTotal!: Counter<string>

  // Core System Metrics
  public nodejsMemoryUsage!: Gauge<string>
  public nodejsCpuUsage!: Gauge<string>
  public nodejsEventLoopLag!: Histogram<string>
  public processUptime!: Gauge<string>
  public activeHandles!: Gauge<string>
  public activeRequests!: Gauge<string>

  // Core Database Metrics
  public databaseConnectionPoolSize!: Gauge<string>
  public databaseQueryDuration!: Histogram<string>
  public databaseQueryTotal!: Counter<string>
  public databaseErrorsTotal!: Counter<string>

  private constructor() {
    this.registry = new Registry()
    this.config = {
      enabled: true,
      prefix: 'app_',
      defaultLabels: {
        app: 'backend',
        env: __CONFIG__.APP.APP_ENV || 'development',
        version: process.env.npm_package_version || '1.0.0'
      },
      collectDefaultMetrics: true,
      collectInterval: 10000 // 10 seconds
    }

    this.initialize()
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): MetricsService {
    if (!MetricsService.instance) {
      MetricsService.instance = new MetricsService()
    }
    return MetricsService.instance
  }

  /**
   * Initialize the metrics service
   */
  private initialize(): void {
    try {
      AppLogger.info('📊 Initializing Metrics Service...')

      // Set default labels
      if (this.config.defaultLabels) {
        this.registry.setDefaultLabels(this.config.defaultLabels)
      }

      // Collect default Node.js metrics
      if (this.config.collectDefaultMetrics) {
        collectDefaultMetrics({
          register: this.registry,
          prefix: this.config.prefix
        })
      }

      // Initialize core metrics
      this.initializeHTTPMetrics()
      this.initializeSystemMetrics()
      this.initializeDatabaseMetrics()

      AppLogger.info('✅ Metrics Service initialized successfully')
    } catch (error) {
      AppLogger.error('❌ Failed to initialize Metrics Service', {
        error: error instanceof Error ? error.message : String(error)
      })
      throw error
    }
  }

  /**
   * Initialize HTTP metrics
   */
  private initializeHTTPMetrics(): void {
    // HTTP Request Duration
    const durationName = `${this.config.prefix}http_request_duration_seconds`
    const existingDuration = this.registry.getSingleMetric(durationName)
    this.httpRequestDuration =
      (existingDuration as Histogram<string>) ||
      new Histogram({
        name: durationName,
        help: 'Duration of HTTP requests in seconds',
        labelNames: ['method', 'route', 'status_code', 'status_class'],
        buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1, 2, 5, 10],
        registers: [this.registry]
      })
    this.metrics.set('http_request_duration_seconds', this.httpRequestDuration)

    // HTTP Requests Total
    const totalName = `${this.config.prefix}http_requests_total`
    const existingTotal = this.registry.getSingleMetric(totalName)
    this.httpRequestsTotal =
      (existingTotal as Counter<string>) ||
      new Counter({
        name: totalName,
        help: 'Total number of HTTP requests',
        labelNames: ['method', 'route', 'status_code', 'status_class'],
        registers: [this.registry]
      })
    this.metrics.set('http_requests_total', this.httpRequestsTotal)

    // HTTP Response Size
    const sizeName = `${this.config.prefix}http_response_size_bytes`
    const existingSize = this.registry.getSingleMetric(sizeName)
    this.httpResponseSize =
      (existingSize as Histogram<string>) ||
      new Histogram({
        name: sizeName,
        help: 'Size of HTTP responses in bytes',
        labelNames: ['method', 'route', 'status_code'],
        buckets: [100, 500, 1000, 5000, 10000, 50000, 100000, 500000, 1000000],
        registers: [this.registry]
      })
    this.metrics.set('http_response_size_bytes', this.httpResponseSize)

    // HTTP Errors Total
    const errorsName = `${this.config.prefix}http_errors_total`
    const existingErrors = this.registry.getSingleMetric(errorsName)
    this.httpErrorsTotal =
      (existingErrors as Counter<string>) ||
      new Counter({
        name: errorsName,
        help: 'Total number of HTTP errors',
        labelNames: ['method', 'route', 'status_code', 'error_type'],
        registers: [this.registry]
      })
    this.metrics.set('http_errors_total', this.httpErrorsTotal)
  }

  /**
   * Initialize system metrics
   */
  private initializeSystemMetrics(): void {
    // Memory Usage
    const memoryName = `${this.config.prefix}nodejs_memory_usage_bytes`
    const existingMemory = this.registry.getSingleMetric(memoryName)
    this.nodejsMemoryUsage =
      (existingMemory as Gauge<string>) ||
      new Gauge({
        name: memoryName,
        help: 'Node.js memory usage in bytes',
        labelNames: ['type'],
        registers: [this.registry]
      })
    this.metrics.set('nodejs_memory_usage_bytes', this.nodejsMemoryUsage)

    // CPU Usage
    const cpuName = `${this.config.prefix}nodejs_cpu_usage_seconds`
    const existingCpu = this.registry.getSingleMetric(cpuName)
    this.nodejsCpuUsage =
      (existingCpu as Gauge<string>) ||
      new Gauge({
        name: cpuName,
        help: 'Node.js CPU usage in seconds',
        labelNames: ['type'],
        registers: [this.registry]
      })
    this.metrics.set('nodejs_cpu_usage_seconds', this.nodejsCpuUsage)

    // Event Loop Lag
    const lagName = `${this.config.prefix}nodejs_event_loop_lag_seconds`
    const existingLag = this.registry.getSingleMetric(lagName)
    this.nodejsEventLoopLag =
      (existingLag as Histogram<string>) ||
      new Histogram({
        name: lagName,
        help: 'Node.js event loop lag in seconds',
        buckets: [0.001, 0.01, 0.05, 0.1, 0.5, 1, 2, 5],
        registers: [this.registry]
      })
    this.metrics.set('nodejs_event_loop_lag_seconds', this.nodejsEventLoopLag)

    // Process Uptime
    const uptimeName = `${this.config.prefix}process_uptime_seconds`
    const existingUptime = this.registry.getSingleMetric(uptimeName)
    this.processUptime =
      (existingUptime as Gauge<string>) ||
      new Gauge({
        name: uptimeName,
        help: 'Node.js process uptime in seconds',
        registers: [this.registry]
      })
    this.metrics.set('process_uptime_seconds', this.processUptime)

    // Active Handles
    const handlesName = `${this.config.prefix}nodejs_active_handles`
    const existingHandles = this.registry.getSingleMetric(handlesName)
    this.activeHandles =
      (existingHandles as Gauge<string>) ||
      new Gauge({
        name: handlesName,
        help: 'Number of active handles',
        registers: [this.registry]
      })
    this.metrics.set('nodejs_active_handles', this.activeHandles)

    // Active Requests
    const requestsName = `${this.config.prefix}nodejs_active_requests`
    const existingRequests = this.registry.getSingleMetric(requestsName)
    this.activeRequests =
      (existingRequests as Gauge<string>) ||
      new Gauge({
        name: requestsName,
        help: 'Number of active requests',
        registers: [this.registry]
      })
    this.metrics.set('nodejs_active_requests', this.activeRequests)
  }

  /**
   * Initialize database metrics
   */
  private initializeDatabaseMetrics(): void {
    // Database Connection Pool Size
    this.databaseConnectionPoolSize = new Gauge({
      name: `${this.config.prefix}database_connection_pool_size`,
      help: 'Database connection pool size',
      labelNames: ['state'],
      registers: [this.registry]
    })
    this.metrics.set('database_connection_pool_size', this.databaseConnectionPoolSize)

    // Database Query Duration
    this.databaseQueryDuration = new Histogram({
      name: `${this.config.prefix}database_query_duration_seconds`,
      help: 'Duration of database queries in seconds',
      labelNames: ['operation', 'model'],
      buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1, 2, 5],
      registers: [this.registry]
    })
    this.metrics.set('database_query_duration_seconds', this.databaseQueryDuration)

    // Database Query Total
    this.databaseQueryTotal = new Counter({
      name: `${this.config.prefix}database_queries_total`,
      help: 'Total number of database queries',
      labelNames: ['operation', 'model', 'status'],
      registers: [this.registry]
    })
    this.metrics.set('database_queries_total', this.databaseQueryTotal)

    // Database Errors Total
    this.databaseErrorsTotal = new Counter({
      name: `${this.config.prefix}database_errors_total`,
      help: 'Total number of database errors',
      labelNames: ['operation', 'model', 'error_code'],
      registers: [this.registry]
    })
    this.metrics.set('database_errors_total', this.databaseErrorsTotal)
  }

  /**
   * Register a custom metric
   */
  public registerMetric(config: MetricConfig): Counter | Gauge | Histogram | Summary {
    const fullName = `${this.config.prefix}${config.name}`

    if (this.metrics.has(config.name)) {
      AppLogger.warn(`⚠️ Metric ${fullName} already registered, returning existing metric`)
      return this.metrics.get(config.name)!
    }

    let metric: Counter | Gauge | Histogram | Summary

    switch (config.type) {
      case MetricType.COUNTER:
        metric = new Counter({
          name: fullName,
          help: config.help,
          labelNames: config.labelNames || [],
          registers: config.registers || [this.registry]
        })
        break
      case MetricType.GAUGE:
        metric = new Gauge({
          name: fullName,
          help: config.help,
          labelNames: config.labelNames || [],
          registers: config.registers || [this.registry]
        })
        break
      case MetricType.HISTOGRAM:
        metric = new Histogram({
          name: fullName,
          help: config.help,
          labelNames: config.labelNames || [],
          buckets: config.buckets || [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
          registers: config.registers || [this.registry]
        })
        break
      case MetricType.SUMMARY:
        metric = new Summary({
          name: fullName,
          help: config.help,
          labelNames: config.labelNames || [],
          percentiles: config.percentiles || [0.5, 0.9, 0.95, 0.99],
          registers: config.registers || [this.registry]
        })
        break
      default:
        throw new Error(`Unknown metric type: ${config.type}`)
    }

    this.metrics.set(config.name, metric)
    AppLogger.info(`📊 Registered custom metric: ${fullName}`)
    return metric
  }

  /**
   * Register a metrics collector
   */
  public registerCollector(collector: BaseMetricsCollector): void {
    const metadata = collector.getMetadata()
    if (this.collectors.has(metadata.name)) {
      AppLogger.warn(`⚠️ Collector ${metadata.name} already registered`)
      return
    }

    this.collectors.set(metadata.name, collector)
    AppLogger.info(`📊 Registered metrics collector: ${metadata.name}`)
  }

  /**
   * Start all collectors
   */
  public async startCollectors(): Promise<void> {
    AppLogger.info('📊 Starting all metrics collectors...')
    for (const [name, collector] of this.collectors) {
      try {
        await collector.start()
      } catch (error) {
        AppLogger.error(`❌ Failed to start collector ${name}`, {
          error: error instanceof Error ? error.message : String(error),
          collector: name
        })
      }
    }
  }

  /**
   * Stop all collectors
   */
  public async stopCollectors(): Promise<void> {
    AppLogger.info('🛑 Stopping all metrics collectors...')
    for (const [name, collector] of this.collectors) {
      try {
        await collector.stop()
      } catch (error) {
        AppLogger.error(`❌ Failed to stop collector ${name}`, {
          error: error instanceof Error ? error.message : String(error),
          collector: name
        })
      }
    }
  }

  /**
   * Get metrics in Prometheus format
   */
  public async getMetrics(): Promise<string> {
    return this.registry.metrics()
  }

  /**
   * Get metrics as JSON
   */
  public async getMetricsJSON(): Promise<any> {
    return this.registry.getMetricsAsJSON()
  }

  /**
   * Clear all metrics
   */
  public clearMetrics(): void {
    this.registry.clear()
    this.metrics.clear()
    AppLogger.info('📊 All metrics cleared')
  }

  /**
   * Increment a counter
   */
  public incrementCounter(name: string, labels?: Labels, value: number = 1): void {
    const metric = this.metrics.get(name) as Counter
    if (!metric) {
      AppLogger.warn(`⚠️ Counter ${name} not found`)
      return
    }
    metric.inc(labels as any, value)
  }

  /**
   * Set a gauge value
   */
  public setGauge(name: string, value: number, labels?: Labels): void {
    const metric = this.metrics.get(name) as Gauge
    if (!metric) {
      AppLogger.warn(`⚠️ Gauge ${name} not found`)
      return
    }
    metric.set(labels as any, value)
  }

  /**
   * Observe a histogram value
   */
  public observeHistogram(name: string, value: number, labels?: Labels): void {
    const metric = this.metrics.get(name) as Histogram
    if (!metric) {
      AppLogger.warn(`⚠️ Histogram ${name} not found`)
      return
    }
    metric.observe(labels as any, value)
  }

  /**
   * Observe a summary value
   */
  public observeSummary(name: string, value: number, labels?: Labels): void {
    const metric = this.metrics.get(name) as Summary
    if (!metric) {
      AppLogger.warn(`⚠️ Summary ${name} not found`)
      return
    }
    metric.observe(labels as any, value)
  }

  /**
   * Start a timer for a histogram
   */
  public startTimer(name: string): TimerFunction {
    const metric = this.metrics.get(name) as Histogram
    if (!metric) {
      AppLogger.warn(`⚠️ Histogram ${name} not found`)
      return () => 0
    }
    return metric.startTimer()
  }

  /**
   * Get registry instance
   */
  public getRegistry(): Registry {
    return this.registry
  }

  /**
   * Get all registered metrics
   */
  public getRegisteredMetrics(): string[] {
    return Array.from(this.metrics.keys())
  }

  /**
   * Get all registered collectors
   */
  public getRegisteredCollectors(): string[] {
    return Array.from(this.collectors.keys())
  }
}

// Export singleton instance
export const metricsService = MetricsService.getInstance()
