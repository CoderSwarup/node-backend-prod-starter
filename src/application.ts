import 'reflect-metadata'
import express, { Express, Request, Response, NextFunction } from 'express'
import cors from 'cors'
import helmet from 'helmet'
import compression from 'compression'
import rateLimit from 'express-rate-limit'
import bodyParser from 'body-parser'
import cookieParser from 'cookie-parser'
import morgan from 'morgan'

import { apiReference } from '@scalar/express-api-reference'
import basicAuth from 'express-basic-auth'
import proxy from 'express-http-proxy'

import { AppError, RateLimitError, TimeoutError } from './core/errors/AppError.js'
import { errorHandler } from './core/errors/errorHandler.js'

import { Context } from './core/Context.js'
import { AppLogger } from './core/logging/logger.js'
import { requestLogger } from './middlewares/requestLogger.js'
import { HTTPStatusCode } from './types/HTTPStatusCode.js'
import { asyncHandler } from './middlewares/asyncHandler.js'
import { notFoundHandler } from './middlewares/notFound.js'
import { BaseModule } from './core/BaseModule.js'
import { requestId } from './middlewares/requestId.js'
import { __CONFIG__ } from './core/config/index.js'
import { AppModule } from './types/AppModule.js'
import { swaggerSpec } from './docs/swagger.config.js'
import { metricsService } from './core/monitoring/MetricsService.js'
import { metricsMiddleware } from './middlewares/metrics.js'
import { SystemMetricsCollector } from './core/monitoring/collectors/SystemMetricsCollector.js'
import { DatabaseMetricsCollector } from './core/monitoring/collectors/DatabaseMetricsCollector.js'
import { ApplicationMetricsCollector } from './core/monitoring/collectors/ApplicationMetricsCollector.js'

export class AppServer {
  private app: Express
  private context: Context
  private modules: AppModule[] = []

  constructor() {
    this.app = express()
    this.context = new Context()
    this.initializeCore()
  }

  private initializeCore(): void {
    // Trust proxy (important for rate limiting and IP detection)
    this.app.set('trust proxy', 1)

    // Request ID middleware (must be first)
    this.app.use(requestId())

    // Security middlewares
    this.app.use(
      helmet({
        contentSecurityPolicy: {
          directives: {
            ...helmet.contentSecurityPolicy.getDefaultDirectives(),
            'script-src': ["'self'", "'unsafe-inline'", "'unsafe-eval'", 'cdn.jsdelivr.net'],
            'style-src': ["'self'", "'unsafe-inline'", 'cdn.jsdelivr.net', 'fonts.googleapis.com'],
            'img-src': ["'self'", 'data:', 'https:', 'cdn.jsdelivr.net'],
            'connect-src': ["'self'", 'https:', 'http:', 'cdn.jsdelivr.net']
          }
        },
        crossOriginEmbedderPolicy: false
      })
    )

    this.app.use(
      cors({
        origin: this.getConfiguredOrigins(),
        credentials: true,
        optionsSuccessStatus: 200,
        allowedHeaders: ['Origin', 'X-Requested-With', 'Content-Type', 'Accept', 'Authorization', 'Sessionid']
      })
    )

    // Request parsing with size limits and error handling
    this.app.use(
      express.json({
        limit: '10mb',
        verify: (req, _, buf) => {
          // Store raw body for webhook signature verification if needed
          ;(req as any).rawBody = buf
        }
      })
    )

    this.app.use(
      express.urlencoded({
        extended: true,
        limit: '10mb'
      })
    )

    this.app.use(
      compression({
        filter: (req, res) => {
          if (req.headers['x-no-compression']) {
            return false
          }
          return compression.filter(req, res)
        }
      })
    )

    // Cookie parser middleware
    this.app.use(cookieParser())

    // Body parser middleware
    this.app.use(bodyParser.json())
    this.app.use(bodyParser.urlencoded({ extended: true }))

    // HTTP request logging
    if (__CONFIG__.SERVER.IS_DEVELOPMENT) {
      this.app.use(morgan('dev'))
    }

    // Request timeout middleware
    this.app.use((_: Request, res: Response, next: NextFunction) => {
      const timeout = setTimeout(() => {
        if (!res.headersSent) {
          next(new TimeoutError('Request timeout'))
        }
      }, __CONFIG__.SERVER.REQUEST_TIMEOUT || 30000)

      res.on('finish', () => clearTimeout(timeout))
      res.on('close', () => clearTimeout(timeout))

      next()
    })

    // Request logging
    this.app.use(requestLogger())

    // Metrics middleware (after requestLogger to have access to requestId if needed)
    this.app.use(metricsMiddleware())

    // Rate limiting
    if (__CONFIG__.SERVER.IS_PRODUCTION) {
      this.app.use(
        rateLimit({
          windowMs: __CONFIG__.SECURITY.RATE_LIMIT.WINDOW_MS,
          max: __CONFIG__.SECURITY.RATE_LIMIT.MAX,
          standardHeaders: true,
          legacyHeaders: false,
          handler: (_: Request, __: Response, next: NextFunction) => {
            next(new RateLimitError())
          },
          skip: (req) => {
            // Skip rate limiting for health check and non-v1 API routes (e.g., Dashy)
            return req.path === '/health' || !req.path.startsWith('/api/v1')
          }
        })
      )
    }

    // Health check endpoint
    this.app.get(
      '/health',
      asyncHandler(async (_: Request, res: Response) => {
        try {
          // Check database connection
          await this.context.prisma.$queryRaw`SELECT 1`

          // Uptime conversion function
          const formatUptime = (seconds: number) => {
            const days = Math.floor(seconds / (3600 * 24))
            seconds %= 3600 * 24
            const hours = Math.floor(seconds / 3600)
            seconds %= 3600
            const minutes = Math.floor(seconds / 60)
            seconds = Math.floor(seconds % 60)
            return `${days}d ${hours}h ${minutes}m ${seconds}s`
          }

          // Memory formatting
          const formatMemory = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(2)} MB`

          // CPU usage formatting
          const formatCPU = (cpuUsage: NodeJS.CpuUsage) =>
            `User: ${(cpuUsage.user / 1000).toFixed(2)}ms, System: ${(cpuUsage.system / 1000).toFixed(2)}ms`

          const uptimeSeconds = process.uptime()
          const healthData = {
            status: 'healthy',
            message: 'Server is running',
            timestamp: new Date().toISOString(),
            uptime: formatUptime(uptimeSeconds),
            environment: __CONFIG__.APP.APP_ENV || __CONFIG__.SERVER.NODE_ENV,
            version: process.env.npm_package_version || '1.0.0',
            memoryUsage: {
              rss: formatMemory(process.memoryUsage().rss),
              heapTotal: formatMemory(process.memoryUsage().heapTotal),
              heapUsed: formatMemory(process.memoryUsage().heapUsed),
              external: formatMemory(process.memoryUsage().external),
              arrayBuffers: formatMemory(process.memoryUsage().arrayBuffers)
            },
            cpuUsage: formatCPU(process.cpuUsage())
          }

          res.status(200).json(healthData)
        } catch (error) {
          throw new AppError(HTTPStatusCode.SERVICE_UNAVAILABLE, 'Service unhealthy', 'SERVICE_UNAVAILABLE', { reason: 'Database connection failed' })
        }
      })
    )

    // Metrics endpoint for Prometheus
    this.app.get(
      '/metrics',
      asyncHandler(async (_: Request, res: Response) => {
        const metrics = await metricsService.getMetrics()
        res.set('Content-Type', 'text/plain; version=0.0.4')
        res.send(metrics)
      })
    )

    this.context.apiEndpoint.push({
      moduleName: 'Monitoring (Prometheus)',
      endPoints: '/metrics'
    })
  }

  public registerModule(module: AppModule): void {
    this.modules.push(module)
    AppLogger.info(`🧩 Registered module: ${module.name}`)
  }

  private async registerModuleRoutes(): Promise<void> {
    // Register routes from all modules
    for (const module of this.modules) {
      if (module instanceof BaseModule) {
        const moduleRouter = module.getRouter()
        this.app.use('/', moduleRouter)
        AppLogger.info(`🛣️ Registered routes for module: ${module.name}`)
      }
    }
  }

  private sortModulesByDependencies(): AppModule[] {
    const sorted: AppModule[] = []
    const visited: Set<string> = new Set()
    const temp: Set<string> = new Set()

    const visit = (module: AppModule) => {
      if (temp.has(module.name)) {
        throw new AppError(HTTPStatusCode.INTERNAL_SERVER_ERROR, `Circular dependency detected: ${module.name}`, 'CIRCULAR_DEPENDENCY')
      }

      if (!visited.has(module.name)) {
        temp.add(module.name)

        if (module.dependencies) {
          module.dependencies.forEach((depName: string) => {
            const dep = this.modules.find((m) => m.name === depName)
            if (!dep) {
              throw new AppError(
                HTTPStatusCode.INTERNAL_SERVER_ERROR,
                `Dependency ${depName} not found for module ${module.name}`,
                'MISSING_DEPENDENCY'
              )
            }
            visit(dep)
          })
        }

        temp.delete(module.name)
        visited.add(module.name)
        sorted.push(module)
      }
    }

    this.modules.forEach(visit)
    return sorted
  }

  public async initializeModules(): Promise<void> {
    const sortedModules = this.sortModulesByDependencies()

    for (const module of sortedModules) {
      try {
        AppLogger.info(`🔧 Initializing module: ${module.name}`)
        await module.initialize(this.context)
        AppLogger.info(`✅ Module ${module.name} initialized successfully`)
      } catch (error) {
        const appError = new AppError(
          HTTPStatusCode.INTERNAL_SERVER_ERROR,
          `Failed to initialize module ${module.name}`,
          'MODULE_INITIALIZATION_ERROR',
          {
            module: module.name,
            originalError: error instanceof Error ? error.message : String(error)
          }
        )

        AppLogger.error(`❌ ${appError.message}`, {
          error: appError,
          context: 'module-initialization'
        })

        throw appError
      }
    }
  }

  public async spark(port: number): Promise<void> {
    try {
      AppLogger.info('✅ Configuration loaded successfully')

      AppLogger.info('🔧 Initializing context...')
      await this.context.initialize()

      AppLogger.info('🔧 Initializing modules...')
      await this.initializeModules()

      AppLogger.info('🛣️ Registering module routes...')
      await this.registerModuleRoutes()

      // Initialize Monitoring Collectors
      this.initializeMonitoring()

      // Initialize API documentation
      this.initializeDocumentation()

      // Initialize Dashy Dashboard Proxy
      this.initializeDashboard()

      // 404 handler (must be after all routes but before error handler)
      this.app.use(notFoundHandler())

      // Global error handler (must be last)
      this.app.use(errorHandler())

      AppLogger.info('🚀 Starting server...')
      const server = this.app.listen(port, async () => {
        await this.context.logApiEndpoints()
        AppLogger.info(`⚡️ App Server running on http://localhost:${port} in ${__CONFIG__.APP.APP_ENV || __CONFIG__.SERVER.NODE_ENV} mode`)
      })

      // Handle server errors
      server.on('error', (err: NodeJS.ErrnoException) => {
        if (err.code === 'EADDRINUSE') {
          throw new AppError(HTTPStatusCode.INTERNAL_SERVER_ERROR, `Port ${port} is already in use`, 'PORT_IN_USE')
        }
        throw err
      })

      // Graceful shutdown handling
      const shutdownSignals = ['SIGTERM', 'SIGINT', 'SIGUSR2']
      shutdownSignals.forEach((signal) => {
        process.on(signal, async () => {
          AppLogger.info(`🛑 Received ${signal}, starting graceful shutdown...`)

          server.close(async () => {
            try {
              await this.shutdown()
              process.exit(0)
            } catch (error) {
              AppLogger.error('❌ Error during shutdown:', { error })
              process.exit(1)
            }
          })

          setTimeout(() => {
            AppLogger.error('⚠️ Forced shutdown due to timeout')
            process.exit(1)
          }, 30000)
        })
      })

      AppLogger.info('🔧 Setting up graceful shutdown handlers...')
      this.gracefulShutdown()

      AppLogger.info('✅ Server setup complete')
    } catch (error) {
      AppLogger.error('❌ Failed to start server:', {
        error: error instanceof Error ? error : new Error(String(error)),
        context: 'server-start'
      })
      throw error
    }
  }

  public getApp(): Express {
    return this.app
  }

  public getContext(): Context {
    return this.context
  }

  /**
   * Initialize API documentation (Scalar + OpenAPI)
   */
  private initializeDocumentation(): void {
    AppLogger.info('Initializing API documentation...')

    // Scalar API Documentation Security
    const authMiddleware = basicAuth({
      users: { [__CONFIG__.DOC.DOC_USERNAME]: __CONFIG__.DOC.DOC_PASSWORD },
      challenge: true,
      realm: 'API Documentation'
    })

    // Serve OpenAPI JSON
    this.app.get('/openapi.json', authMiddleware, (_req: Request, res: Response) => {
      res.setHeader('Content-Type', 'application/json')
      res.send(swaggerSpec)
    })
    this.context.apiEndpoint.push({
      moduleName: 'API Documentation (OpenAPI JSON)',
      endPoints: '/openapi.json'
    })

    // Scalar API Reference
    this.app.use(
      '/reference',
      authMiddleware,
      apiReference({
        content: swaggerSpec,
        theme: 'bluePlanet',
        darkMode: true,
        layout: 'modern',
        hideDownloadButton: false,
        searchHotKey: 'k'
      })
    )

    this.context.apiEndpoint.push({
      moduleName: 'API Documentation (Scalar)',
      endPoints: '/reference'
    })

    AppLogger.info('✅ API documentation available at /reference and /openapi.json')
  }

  /**
   * Initialize Application Metrics Monitoring
   */
  private initializeMonitoring(): void {
    AppLogger.info('📊 Initializing Monitoring Collectors...')

    // Register System Metrics Collector
    metricsService.registerCollector(new SystemMetricsCollector())

    // Register Database Metrics Collector
    metricsService.registerCollector(new DatabaseMetricsCollector(this.context.prisma))

    // Register Application Metrics Collector
    metricsService.registerCollector(new ApplicationMetricsCollector())

    // Start all collectors
    metricsService.startCollectors().catch((err) => {
      AppLogger.error('❌ Failed to start metrics collectors', { error: err })
    })

    AppLogger.info('✅ Monitoring Collectors initialized')
  }

  /**
   * Initialize Dashy Dashboard Proxy
   */
  private initializeDashboard(): void {
    AppLogger.info('🎨 Initializing Dashy Dashboard Proxy...')

    const dashyUrl = __CONFIG__.DASHY_URL || 'http://dashy:8080'
    this.app.use(
      '/',
      proxy(dashyUrl, {
        proxyReqPathResolver: (req) => {
          return req.url
        },
        skipToNextHandlerFilter: (proxyRes) => {
          // If Dashy returns 404, we might want to let Express handle it (e.g. for API routes)
          // However, since we want Dashy to be the root, we usually want it to handle its own assets.
          return proxyRes.statusCode === 404
        }
        // Only proxy if it's not an API request (optional, depends on structure)
        // For now, we'll let it handle anything that reaches this point.
      })
    )

    this.context.apiEndpoint.push({
      moduleName: 'Dashboard (Dashy)',
      endPoints: '/'
    })

    AppLogger.info(`✅ Dashy Dashboard proxy initialized (target: ${dashyUrl})`)
  }

  private gracefulShutdown(): void {
    process.on('SIGINT', () => {
      this.shutdown()
      AppLogger.error('Manually Shutting Down', 'notice')
      process.exit(1)
    })
    process.on('SIGTERM', () => {
      this.shutdown()
      AppLogger.error('Error Occured', 'error')
      process.exit(1)
    })
    process.on('uncaughtException', (err, origin) => {
      AppLogger.error(`Uncaught Exception ${err.name} ${err.message}${err.stack}`, 'error')
      AppLogger.error(`Origin Of Error ${origin} `, 'error')
    })
    process.on('unhandledRejection', (reason, promise) => {
      AppLogger.error(`Unhandled Rejection at ${promise}, reason: ${reason}`, 'error')
    })
  }

  private getConfiguredOrigins(): string[] | string {
    return __CONFIG__.SERVER.IS_PRODUCTION && __CONFIG__.APP.ALLOWED_ORIGINS.length > 0 ? __CONFIG__.APP.ALLOWED_ORIGINS : '*'
  }

  public async shutdown(): Promise<void> {
    AppLogger.info('🛠️ Shutting down application...')

    // Shutdown modules in reverse order
    for (let i = this.modules.length - 1; i >= 0; i--) {
      const module = this.modules[i]
      if (module.onShutdown) {
        try {
          AppLogger.info(`🧩 Shutting down module: ${module.name}`)
          await module.onShutdown()
        } catch (error) {
          AppLogger.error(`❌ Error shutting down module ${module.name}`, {
            error: error instanceof Error ? error : new Error(String(error)),
            module: module.name,
            context: 'module-shutdown'
          })
        }
      }
    }

    // Shutdown context
    await this.context.shutdown()

    // Shutdown metrics
    await metricsService.stopCollectors()

    AppLogger.info('✅ Application shutdown complete')
  }
}
