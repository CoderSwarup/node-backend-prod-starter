import { Registry, Counter, Gauge, Histogram, Summary } from 'prom-client'

/**
 * Metric type enumeration
 */
export enum MetricType {
  COUNTER = 'counter',
  GAUGE = 'gauge',
  HISTOGRAM = 'histogram',
  SUMMARY = 'summary'
}

/**
 * Metric configuration interface
 */
export interface MetricConfig {
  name: string
  help: string
  type: MetricType
  labelNames?: string[]
  buckets?: number[] // For histograms
  percentiles?: number[] // For summaries
  registers?: Registry[]
}

/**
 * Collector configuration interface
 */
export interface CollectorConfig {
  name: string
  enabled: boolean
  interval?: number // Collection interval in milliseconds
  labels?: Record<string, string>
}

/**
 * Metrics snapshot interface
 */
export interface MetricsSnapshot {
  timestamp: Date
  metrics: Record<string, number>
}

/**
 * System metrics interface
 */
export interface SystemMetrics {
  memoryUsageRSS: number
  memoryUsageHeapTotal: number
  memoryUsageHeapUsed: number
  memoryUsageExternal: number
  memoryUsageArrayBuffers: number
  cpuUsageUser: number
  cpuUsageSystem: number
  eventLoopLag: number
  processUptime: number
  activeHandles: number
  activeRequests: number
}

/**
 * Database metrics interface
 */
export interface DatabaseMetrics {
  connectionPoolSize: number
  activeConnections: number
  idleConnections: number
  queryCount: number
  queryDuration: number
  transactionCount: number
  errorCount: number
}

/**
 * HTTP metrics interface
 */
export interface HTTPMetrics {
  requestCount: number
  requestDuration: number
  responseSize: number
  errorCount: number
  statusCodes: Record<string, number>
}

/**
 * Metric types union
 */
export type Metric = Counter | Gauge | Histogram | Summary

/**
 * Labels type
 */
export type Labels = Record<string, string | number>

/**
 * Timer function type
 */
export type TimerFunction = (labels?: Labels) => number

/**
 * Metrics service configuration
 */
export interface MetricsServiceConfig {
  enabled: boolean
  prefix?: string
  defaultLabels?: Labels
  collectDefaultMetrics?: boolean
  collectInterval?: number
}
