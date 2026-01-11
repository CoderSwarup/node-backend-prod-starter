import { AppLogger } from '../logging/logger.js'
import { CollectorConfig } from './types.js'

/**
 * Abstract base class for metrics collectors
 * Follows the Template Method pattern similar to BaseService and BaseModule
 */
export abstract class BaseMetricsCollector {
  protected config: CollectorConfig
  protected intervalId?: NodeJS.Timeout
  protected isRunning: boolean = false

  constructor(config: CollectorConfig) {
    this.config = config
  }

  /**
   * Start the metrics collector
   */
  public async start(): Promise<void> {
    if (!this.config.enabled) {
      AppLogger.info(`📊 Metrics collector ${this.config.name} is disabled`)
      return
    }

    if (this.isRunning) {
      AppLogger.warn(`⚠️ Metrics collector ${this.config.name} is already running`)
      return
    }

    try {
      AppLogger.info(`📊 Starting metrics collector: ${this.config.name}`)

      await this.onBeforeStart()
      await this.initialize()

      // If interval is set, collect metrics periodically
      if (this.config.interval && this.config.interval > 0) {
        this.intervalId = setInterval(async () => {
          try {
            await this.collect()
          } catch (error) {
            AppLogger.error(`❌ Error collecting metrics in ${this.config.name}`, {
              error: error instanceof Error ? error.message : String(error),
              collector: this.config.name
            })
          }
        }, this.config.interval)
      }

      // Collect initial metrics
      await this.collect()

      this.isRunning = true
      await this.onAfterStart()

      AppLogger.info(`✅ Metrics collector ${this.config.name} started successfully`)
    } catch (error) {
      AppLogger.error(`❌ Failed to start metrics collector ${this.config.name}`, {
        error: error instanceof Error ? error.message : String(error),
        collector: this.config.name
      })
      throw error
    }
  }

  /**
   * Stop the metrics collector
   */
  public async stop(): Promise<void> {
    if (!this.isRunning) {
      return
    }

    try {
      AppLogger.info(`🛑 Stopping metrics collector: ${this.config.name}`)

      await this.onBeforeStop()

      if (this.intervalId) {
        clearInterval(this.intervalId)
        this.intervalId = undefined
      }

      await this.cleanup()

      this.isRunning = false
      await this.onAfterStop()

      AppLogger.info(`✅ Metrics collector ${this.config.name} stopped successfully`)
    } catch (error) {
      AppLogger.error(`❌ Error stopping metrics collector ${this.config.name}`, {
        error: error instanceof Error ? error.message : String(error),
        collector: this.config.name
      })
      throw error
    }
  }

  /**
   * Initialize the collector
   * Override this method to setup metrics, connections, etc.
   */
  protected abstract initialize(): Promise<void>

  /**
   * Collect metrics
   * Override this method to implement the actual metrics collection logic
   */
  protected abstract collect(): Promise<void>

  /**
   * Cleanup resources
   * Override this method to cleanup resources when stopping
   */
  protected abstract cleanup(): Promise<void>

  /**
   * Hook called before collector starts
   * Override for custom pre-start logic
   */
  protected async onBeforeStart(): Promise<void> {
    // Default implementation - can be overridden
  }

  /**
   * Hook called after collector starts
   * Override for custom post-start logic
   */
  protected async onAfterStart(): Promise<void> {
    // Default implementation - can be overridden
  }

  /**
   * Hook called before collector stops
   * Override for custom pre-stop logic
   */
  protected async onBeforeStop(): Promise<void> {
    // Default implementation - can be overridden
  }

  /**
   * Hook called after collector stops
   * Override for custom post-stop logic
   */
  protected async onAfterStop(): Promise<void> {
    // Default implementation - can be overridden
  }

  /**
   * Get collector metadata
   */
  public getMetadata() {
    return {
      name: this.config.name,
      enabled: this.config.enabled,
      interval: this.config.interval,
      isRunning: this.isRunning
    }
  }

  /**
   * Check if collector is running
   */
  public isCollectorRunning(): boolean {
    return this.isRunning
  }
}
