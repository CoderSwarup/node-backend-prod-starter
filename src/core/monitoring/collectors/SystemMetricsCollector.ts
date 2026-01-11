import { BaseMetricsCollector } from '../BaseMetricsCollector.js'
import { metricsService } from '../MetricsService.js'
import { AppLogger } from '../../logging/logger.js'

/**
 * SystemMetricsCollector - Collects Node.js system-level metrics
 * Tracks CPU, memory, event loop, and process information
 */
export class SystemMetricsCollector extends BaseMetricsCollector {
  private lastCpuUsage?: NodeJS.CpuUsage

  constructor() {
    super({
      name: 'SystemMetricsCollector',
      enabled: true,
      interval: 5000 // Collect every 5 seconds
    })
  }

  protected async initialize(): Promise<void> {
    AppLogger.info('📊 Initializing SystemMetricsCollector...')
    this.lastCpuUsage = process.cpuUsage()
  }

  protected async collect(): Promise<void> {
    try {
      // Collect memory metrics
      this.collectMemoryMetrics()

      // Collect CPU metrics
      this.collectCPUMetrics()

      // Collect event loop lag
      this.collectEventLoopLag()

      // Collect process metrics
      this.collectProcessMetrics()
    } catch (error) {
      AppLogger.error('❌ Error collecting system metrics', {
        error: error instanceof Error ? error.message : String(error)
      })
    }
  }

  protected async cleanup(): Promise<void> {
    AppLogger.info('🧹 Cleaning up SystemMetricsCollector...')
    // No cleanup needed for system metrics
  }

  /**
   * Collect memory usage metrics
   */
  private collectMemoryMetrics(): void {
    const memoryUsage = process.memoryUsage()

    metricsService.nodejsMemoryUsage.set({ type: 'rss' }, memoryUsage.rss)
    metricsService.nodejsMemoryUsage.set({ type: 'heap_total' }, memoryUsage.heapTotal)
    metricsService.nodejsMemoryUsage.set({ type: 'heap_used' }, memoryUsage.heapUsed)
    metricsService.nodejsMemoryUsage.set({ type: 'external' }, memoryUsage.external)
    metricsService.nodejsMemoryUsage.set({ type: 'array_buffers' }, memoryUsage.arrayBuffers)
  }

  /**
   * Collect CPU usage metrics
   */
  private collectCPUMetrics(): void {
    if (!this.lastCpuUsage) {
      this.lastCpuUsage = process.cpuUsage()
      return
    }

    const currentCpuUsage = process.cpuUsage(this.lastCpuUsage)

    // Convert microseconds to seconds
    const userCpuSeconds = currentCpuUsage.user / 1_000_000
    const systemCpuSeconds = currentCpuUsage.system / 1_000_000

    metricsService.nodejsCpuUsage.set({ type: 'user' }, userCpuSeconds)
    metricsService.nodejsCpuUsage.set({ type: 'system' }, systemCpuSeconds)

    this.lastCpuUsage = process.cpuUsage()
  }

  /**
   * Collect event loop lag
   */
  private collectEventLoopLag(): void {
    const start = Date.now()

    setImmediate(() => {
      const lag = (Date.now() - start) / 1000 // Convert to seconds
      metricsService.nodejsEventLoopLag.observe(lag)
    })
  }

  /**
   * Collect process metrics
   */
  private collectProcessMetrics(): void {
    // Process uptime
    const uptime = process.uptime()
    metricsService.processUptime.set(uptime)

    // Active handles and requests (using internal process._getActiveHandles)
    // Note: These are internal APIs and may not be available in all environments
    try {
      const handles = (process as any)._getActiveHandles?.() || []
      const requests = (process as any)._getActiveRequests?.() || []

      metricsService.activeHandles.set(handles.length)
      metricsService.activeRequests.set(requests.length)
    } catch (error) {
      // Ignore errors if internal APIs are not available
    }
  }
}
