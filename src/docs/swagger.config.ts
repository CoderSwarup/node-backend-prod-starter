import swaggerJsdoc from 'swagger-jsdoc'
import { __CONFIG__ } from '../core/config/index.js'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

/**
 * Swagger configuration
 * Uses the consolidated openapi.yaml file as the source of truth
 */
const swaggerOptions: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: __CONFIG__.DOC.API_TITLE || 'Backend API',
      version: __CONFIG__.DOC.DOC_API_VERSION || '1.0.0',
      description: __CONFIG__.DOC.API_DESCRIPTION || 'API Documentation'
    },
    servers: [
      {
        url: `${__CONFIG__.APP.APP_URL}/${__CONFIG__.APP.API_VERSION || 'v1'}`,
        description: __CONFIG__.SERVER.IS_PRODUCTION ? 'Production server' : 'Development server'
      }
    ]
  },
  // Use the YAML file as the source.
  // swagger-jsdoc will merge this with the definition above.
  apis: [path.resolve(__dirname, 'openapi.yaml')]
}

/**
 * Generate OpenAPI specification
 */
export const swaggerSpec = swaggerJsdoc(swaggerOptions)
