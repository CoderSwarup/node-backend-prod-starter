import 'dotenv/config'
import 'reflect-metadata'
import { AppLogger } from './core/logging/logger.js'
import { AppServer } from './application.js'
import { __CONFIG__ } from './core/config/index.js'
import { AuthModule } from './modules/Auth/AuthModule.js'

// Main application bootstrap function
async function bootstrap() {
  try {
    AppLogger.info('📦 Starting application bootstrap')

    // Initialize the App Server
    const app = new AppServer()

    AppLogger.info('🔧 Registering modules...')

    // Register application modules
    app.registerModule(new AuthModule())

    AppLogger.info('✅ All modules registered successfully')

    // Start the server
    await app.spark(__CONFIG__.APP.APP_PORT || __CONFIG__.SERVER.PORT || 8000)

    AppLogger.info('💥 App sparked successfully')
  } catch (error) {
    AppLogger.error('❌ Bootstrap error details:', error)

    AppLogger.error('🔴 Failed to initialize application:', {
      error: error instanceof Error ? error : new Error(String(error)),
      context: 'application-initialization',
      stack: error instanceof Error ? error.stack : undefined,
      message: error instanceof Error ? error.message : String(error)
    })
    process.exit(1)
  }
}

// Start the application
bootstrap().catch((err) => {
  AppLogger.error('❌ Unhandled bootstrap error:', err)
  AppLogger.error('Bootstrap error:', {
    error: err instanceof Error ? err : new Error(String(err)),
    stack: err instanceof Error ? err.stack : undefined
  })
  process.exit(1)
})
