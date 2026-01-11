import { PrismaClient } from '../generated/prisma/client.js'
import { AppLogger } from './logging/logger.js'
import { __CONFIG__, ConfigType } from './config/index.js'
import { prismaClient } from './config/prismaClient.js'
import { ApiEndPoints } from '../types/types.js'
import { metricsService, MetricsService } from './monitoring/MetricsService.js'

export class Context {
  public prisma: PrismaClient
  public config: ConfigType
  public metrics: MetricsService
  public apiVersion: string = __CONFIG__.APP.API_VERSION
  public apiEndpoint: ApiEndPoints[] = []

  constructor() {
    this.prisma = prismaClient
    this.config = __CONFIG__
    this.metrics = metricsService
  }

  public async initialize(): Promise<void> {
    try {
      await this.prisma.$connect()
      AppLogger.info('🗄️ Database connected successfully')
    } catch (error) {
      AppLogger.error('❌ Database connection failed', error)
      throw error
    }
  }

  public async logApiEndpoints(): Promise<void> {
    // Log all registered API endpoints Proper Format
    AppLogger.info('📚 Registered API Endpoints:')
    this.apiEndpoint.forEach((endpoint) => {
      AppLogger.info(`- Module: ${endpoint.moduleName}, Endpoint: ${endpoint.endPoints}`)
    })
  }

  public async shutdown(): Promise<void> {
    try {
      await this.prisma.$disconnect()
      AppLogger.info('🗄️ Database disconnected successfully')
    } catch (error) {
      AppLogger.error('❌ Database disconnection failed', error)
      throw error
    }
  }
}
