import { BaseModule } from '../../core/BaseModule.js'
import { AuthService } from './auth.service.js'
import { AuthController } from './auth.controller.js'
import { AuthRoutes } from './auth.routes.js'
import { AppLogger } from '../../core/logging/logger.js'
import { __CONFIG__ } from '../../core/config/index.js'
import { EUserRoles } from '../../core/constants/constants.js'

export class AuthModule extends BaseModule {
  public readonly name = 'AuthModule'
  public readonly version = '1.0.0'
  public readonly dependencies = [] // No dependencies for this module

  private authService!: AuthService
  private authController!: AuthController
  private authRoutes!: AuthRoutes

  /**
   * Setup module services
   */
  protected async setupServices(): Promise<void> {
    // Validate JWT configuration
    if (!__CONFIG__.SECURITY.JWT_SECRET_TOKEN) {
      throw new Error('JWT_SECRET is required in environment variables')
    }

    // Initialize service
    this.authService = new AuthService(this.context.prisma)
    AppLogger.info('AuthService initialized successfully')
  }

  /**
   * Setup module routes
   */
  protected async setupRoutes(): Promise<void> {
    // Initialize controller
    this.authController = new AuthController(this.authService)
    AppLogger.info('AuthController initialized successfully')

    // Initialize routes
    this.authRoutes = new AuthRoutes(this.authController)
    AppLogger.info('AuthRoutes initialized successfully')

    // Mount routes under /v1/auth
    this.router.use(`/${this.context.apiVersion}/auth`, this.authRoutes.getRouter())
    this.context.apiEndpoint.push({
      moduleName: this.name,
      endPoints: `/${this.context.apiVersion}/auth`
    })
    AppLogger.info(`AuthModule routes mounted at /${this.context.apiVersion}/auth`)
  }

  /**
   * Custom initialization logic before services setup
   */
  protected async onBeforeInit(): Promise<void> {
    // Validate that required database tables exist
    try {
      // Check if User table exists and has required fields
      const sampleUser = await this.context.prisma.user.findFirst({
        select: { id: true, email: true, role: true }
      })
      AppLogger.info('User table validation passed', {
        sampleUserExists: !!sampleUser
      })
    } catch (error) {
      const originalError = error instanceof Error ? error.message : String(error)
      throw new Error(`User table validation failed: ${originalError}. Please check database connection, schema, and migrations.`)
    }

    // Validate JWT configuration
    if (!__CONFIG__.SECURITY.JWT_SECRET_TOKEN) {
      throw new Error('JWT_SECRET environment variable is required for authentication module')
    }

    if (!__CONFIG__.SECURITY.JWT_EXPIRES_IN) {
      AppLogger.warn('JWT_EXPIRES_IN not set, using default value: 1d')
    }
  }

  /**
   * Custom initialization logic after routes setup
   */
  protected async onAfterInit(): Promise<void> {
    // Create default admin user if none exists
    await this.createDefaultAdmin()

    // Log authentication module status
    AppLogger.info('Authentication module initialized with the following configuration:', {
      jwtExpiresIn: __CONFIG__.SECURITY.JWT_EXPIRES_IN,
      jwtIssuer: __CONFIG__.SECURITY.JWT_ISSUER,
      environment: __CONFIG__.APP.APP_ENV
    })
  }

  /**
   * Module-specific health check
   */
  public async healthCheck(): Promise<{ status: 'healthy' | 'unhealthy'; details?: any }> {
    try {
      // Check database connectivity
      const userCount = await this.context.prisma.user.count()

      // Check JWT configuration
      const jwtConfigured = !!__CONFIG__.SECURITY.JWT_SECRET_TOKEN

      // Get user statistics
      const activeUsers = await this.context.prisma.user.count({
        where: { status: 'ACTIVE' }
      })

      const adminUsers = await this.context.prisma.user.count({
        where: { role: EUserRoles.ADMIN }
      })

      const isHealthy = jwtConfigured && userCount >= 0

      return {
        status: isHealthy ? 'healthy' : 'unhealthy',
        details: {
          jwtConfigured,
          totalUsers: userCount,
          activeUsers,
          adminUsers,
          lastChecked: new Date().toISOString()
        }
      }
    } catch (error) {
      AppLogger.error('AuthModule health check failed', { error })
      return {
        status: 'unhealthy',
        details: {
          error: error instanceof Error ? error.message : String(error),
          lastChecked: new Date().toISOString()
        }
      }
    }
  }

  /**
   * Cleanup resources when module is shutting down
   */
  protected async cleanup(): Promise<void> {
    // Perform cleanup tasks
    AppLogger.info('Cleaning up AuthModule resources...')

    // In a real application, you might want to:
    // - Invalidate active tokens
    // - Clear authentication caches
    // - Close any additional connections

    AppLogger.info('AuthModule cleanup completed')
  }

  /**
   * Create default admin user if none exists
   */
  private async createDefaultAdmin(): Promise<void> {
    try {
      const adminCount = await this.context.prisma.user.count({
        where: { role: EUserRoles.ADMIN }
      })

      if (adminCount === 0) {
        const defaultAdminEmail = process.env.DEFAULT_ADMIN_EMAIL || 'admin@example.com'
        const defaultAdminPassword = process.env.DEFAULT_ADMIN_PASSWORD || 'Admin123!'

        if (defaultAdminPassword === 'Admin123!') {
          AppLogger.warn('⚠️ Using default admin password. Please change it immediately in production!')
        }

        await this.authService.register({
          email: defaultAdminEmail,
          password: defaultAdminPassword,
          firstName: 'Admin',
          lastName: 'User',
          role: EUserRoles.ADMIN
        })

        AppLogger.info('🔐 Default admin user created', {
          email: defaultAdminEmail,
          role: EUserRoles.ADMIN
        })
      }
    } catch (error) {
      AppLogger.error('Failed to create default admin user', { error })
      // Don't throw error here as it's not critical for module initialization
    }
  }

  // Getter methods for accessing module components (useful for testing and integration)
  public getAuthService(): AuthService {
    return this.authService
  }

  public getAuthController(): AuthController {
    return this.authController
  }

  /**
   * Get authentication statistics for monitoring
   */
  public async getModuleStats() {
    try {
      const [totalUsers, activeUsers, adminUsers] = await Promise.all([
        this.context.prisma.user.count(),
        this.context.prisma.user.count({ where: { status: 'ACTIVE' } }),
        this.context.prisma.user.count({ where: { role: EUserRoles.ADMIN } })
      ])

      return {
        totalUsers,
        activeUsers,
        adminUsers,

        regularUsers: totalUsers - adminUsers
      }
    } catch (error) {
      AppLogger.error('Failed to get AuthModule stats', { error })
      throw error
    }
  }
}
