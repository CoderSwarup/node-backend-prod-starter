import { BaseMetricsCollector } from '../BaseMetricsCollector.js'
import { metricsService } from '../MetricsService.js'
import { AppLogger } from '../../logging/logger.js'
import { PrismaClient } from '../../../generated/prisma/client.js'

/**
 * DatabaseMetricsCollector - Collects Prisma/PostgreSQL database metrics
 * Tracks connection pool, query performance, and database health
 */
export class DatabaseMetricsCollector extends BaseMetricsCollector {
  private prisma: PrismaClient
  private queryCount: number = 0
  private errorCount: number = 0

  constructor(prisma: PrismaClient) {
    super({
      name: 'DatabaseMetricsCollector',
      enabled: true,
      interval: 10000 // Collect every 10 seconds
    })
    this.prisma = prisma
  }

  protected async initialize(): Promise<void> {
    AppLogger.info('📊 Initializing DatabaseMetricsCollector...')

    // Set up Prisma query event listeners for real-time metrics
    this.setupPrismaEvents()
  }

  protected async collect(): Promise<void> {
    try {
      // Collect connection pool metrics
      await this.collectConnectionPoolMetrics()

      // Test database connectivity and measure latency
      await this.collectConnectivityMetrics()
    } catch (error) {
      AppLogger.error('❌ Error collecting database metrics', {
        error: error instanceof Error ? error.message : String(error)
      })
    }
  }

  protected async cleanup(): Promise<void> {
    AppLogger.info('🧹 Cleaning up DatabaseMetricsCollector...')
    // Cleanup is handled by Context shutdown
  }

  /**
   * Setup Prisma event listeners for real-time metrics
   */
  private setupPrismaEvents(): void {
    // Listen to query events
    this.prisma.$on('query' as never, (e: any) => {
      const duration = e.duration / 1000 // Convert ms to seconds
      const operation = this.extractOperation(e.query)
      const model = this.extractModel(e.query)

      // Track query duration
      metricsService.databaseQueryDuration.observe({ operation, model }, duration)

      // Increment query counter
      metricsService.databaseQueryTotal.inc({
        operation,
        model,
        status: 'success'
      })

      this.queryCount++
    })

    // Listen to error events
    this.prisma.$on('error' as never, (e: any) => {
      const operation = 'unknown'
      const model = 'unknown'
      const errorCode = e.code || 'UNKNOWN'

      // Increment error counter
      metricsService.databaseErrorsTotal.inc({
        operation,
        model,
        error_code: errorCode
      })

      this.errorCount++

      AppLogger.error('❌ Database error captured', {
        error: e.message,
        code: errorCode
      })
    })
  }

  /**
   * Collect connection pool metrics
   */
  private async collectConnectionPoolMetrics(): Promise<void> {
    try {
      // Note: Prisma doesn't expose connection pool metrics directly
      // We use a workaround by executing a simple query and monitoring active connections

      // Get current database metrics from PostgreSQL
      const result = await this.prisma.$queryRaw<any[]>`
                SELECT 
                    (SELECT count(*) FROM pg_stat_activity WHERE state = 'active') as active_connections,
                    (SELECT count(*) FROM pg_stat_activity WHERE state = 'idle') as idle_connections,
                    (SELECT count(*) FROM pg_stat_activity) as total_connections
            `

      if (result && result.length > 0) {
        const metrics = result[0]

        metricsService.databaseConnectionPoolSize.set({ state: 'active' }, Number(metrics.active_connections) || 0)
        metricsService.databaseConnectionPoolSize.set({ state: 'idle' }, Number(metrics.idle_connections) || 0)
        metricsService.databaseConnectionPoolSize.set({ state: 'total' }, Number(metrics.total_connections) || 0)
      }
    } catch (error) {
      AppLogger.error('❌ Error collecting connection pool metrics', {
        error: error instanceof Error ? error.message : String(error)
      })
    }
  }

  /**
   * Collect database connectivity and latency metrics
   */
  private async collectConnectivityMetrics(): Promise<void> {
    try {
      const start = Date.now()

      // Simple ping query to measure latency
      await this.prisma.$queryRaw`SELECT 1`

      const duration = (Date.now() - start) / 1000 // Convert to seconds

      // Track connectivity latency
      metricsService.databaseQueryDuration.observe({ operation: 'ping', model: 'system' }, duration)
    } catch (error) {
      AppLogger.error('❌ Error collecting connectivity metrics', {
        error: error instanceof Error ? error.message : String(error)
      })

      metricsService.databaseErrorsTotal.inc({
        operation: 'ping',
        model: 'system',
        error_code: 'CONNECTIVITY_ERROR'
      })
    }
  }

  /**
   * Extract operation type from query string
   */
  private extractOperation(query: string): string {
    const normalizedQuery = query.trim().toUpperCase()

    if (normalizedQuery.startsWith('SELECT')) return 'select'
    if (normalizedQuery.startsWith('INSERT')) return 'insert'
    if (normalizedQuery.startsWith('UPDATE')) return 'update'
    if (normalizedQuery.startsWith('DELETE')) return 'delete'
    if (normalizedQuery.startsWith('BEGIN')) return 'transaction'
    if (normalizedQuery.startsWith('COMMIT')) return 'commit'
    if (normalizedQuery.startsWith('ROLLBACK')) return 'rollback'

    return 'other'
  }

  /**
   * Extract model/table name from query string
   */
  private extractModel(query: string): string {
    try {
      // Simple pattern matching for common Prisma queries
      const fromMatch = query.match(/FROM\s+"[^"]*"\."([^"]+)"/i)
      const intoMatch = query.match(/INTO\s+"[^"]*"\."([^"]+)"/i)
      const updateMatch = query.match(/UPDATE\s+"[^"]*"\."([^"]+)"/i)

      if (fromMatch) return fromMatch[1]
      if (intoMatch) return intoMatch[1]
      if (updateMatch) return updateMatch[1]

      return 'unknown'
    } catch (error) {
      return 'unknown'
    }
  }

  /**
   * Get collector statistics
   */
  public getStats() {
    return {
      queryCount: this.queryCount,
      errorCount: this.errorCount
    }
  }
}
