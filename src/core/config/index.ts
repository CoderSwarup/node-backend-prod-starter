import { EApplicationEnvironments } from '../constants/constants.js'
import { AppLogger } from '../logging/logger.js'

const APP_ENV: string = String(process.env.APP_ENV) || 'DEVELOPMENT'
const APP_PORT: number = Number(process.env.APP_PORT) || 5000
const APP_DOMAIN: string = String(process.env.APP_DOMAIN) || 'localhost'

const __config = {
  SERVER: {
    NODE_ENV: APP_ENV || process.env.NODE_ENV || 'DEVELOPMENT',
    PORT: Number(APP_PORT || process.env.PORT || 8000),
    REQUEST_TIMEOUT: parseInt(process.env.REQUEST_TIMEOUT || '30000'),
    IS_DEVELOPMENT: process.env.APP_ENV === EApplicationEnvironments.DEVELOPMENT,
    IS_PRODUCTION: process.env.APP_ENV === EApplicationEnvironments.PRODUCTION,
    IS_TEST: process.env.APP_ENV === EApplicationEnvironments.TESTING
  },
  APP: {
    APP_PORT,
    APP_ENV,
    API_VERSION: String(process.env.API_VERSION),
    APP_DOMAIN,
    APP_URL: APP_ENV === 'DEVELOPMENT' || APP_ENV === 'undefined' ? `http://localhost:${APP_PORT}` : `https://${APP_DOMAIN}`,
    ALLOWED_PRIMARY_DOMAINS: String(process.env.ALLOWED_PRIMARY_DOMAINS),
    ALLOWED_ORIGINS: String(process.env.ALLOWED_ORIGINS).split(',')
  },
  DOC: {
    API_TITLE: String(process.env.API_TITLE) || 'Backend API',
    API_DESCRIPTION: String(process.env.API_DESCRIPTION) || 'This is the API documentation for the Backend application.',
    DOC_API_VERSION: String(process.env.DOC_API_VERSION) || '1.0.0',
    DOC_USERNAME: String(process.env.DOC_USERNAME) || 'admin',
    DOC_PASSWORD: String(process.env.DOC_PASSWORD) || 'admin'
  },
  SECURITY: {
    SALT: String(process.env.SALT),
    JWT_SECRET_TOKEN: String(process.env.JWT_SECRET_TOKEN),
    APP_SECRET: String(process.env.APP_SECRET),
    COOKIE_SECRET: String(process.env.COOKIE_SECRET),
    SESSION_SECRET: String(process.env.SESSION_SECRET),
    JWT_EXPIRES_IN: String(process.env.JWT_EXPIRES_IN) || '1d',
    JWT_ISSUER: String(process.env.JWT_ISSUER) || 'my-app',
    RATE_LIMIT: {
      WINDOW_MS: Number(process.env.RATE_LIMIT_WINDOW_MS) || 900000,
      MAX: Number(process.env.RATE_LIMIT_MAX) || 1000
    }
  },
  DATABASE: {
    DB_DIALECT: String(process.env.DB_DIALECT) || 'postgres',
    DATABASE_URL: String(process.env.DATABASE_URL),
    DB_NAME: String(process.env.DB_NAME),
    DB_HOST: String(process.env.DB_HOST),
    DB_USER: String(process.env.DB_USER),
    DB_PASS: String(process.env.DB_PASS),
    DB_PORT: Number(process.env.DB_PORT) || 5432,
    DB_LOGGING: String(process.env.DB_LOGGING) || 'true',
    DB_POOL_MIN: Number(process.env.DB_POOL_MIN) || 2,
    DB_POOL_MAX: Number(process.env.DB_POOL_MAX) || 5
  },
  CACHE: {
    CACHE_ENBALED: String(process.env.CACHE_ENBALED),
    CACHE_HOST: String(process.env.CACHE_HOST),
    CACHE_PORT: Number(process.env.CACHE_PORT) || 6379
  },
  LOGGING: {
    LOG_LEVEL: String(process.env.LOG_LEVEL) || 'info',
    LOG_TO_FILE: String(process.env.LOG_TO_FILE) || 'true',
    LOG_FILE_PATH: String(process.env.LOG_FILE_PATH) || 'logs/app.log',
    LOKI_URL: String(process.env.LOKI_URL) || 'http://localhost:3100'
  },
  DASHY_URL: String(process.env.DASHY_URL) || 'http://localhost:8080'
}

export type ConfigType = typeof __config

export const ConfigService = {
  /**
   * A function that retrieves a value from the config based on the provided key.
   *
   * @param {keyof typeof __config} key - the key of the config to retrieve the value from
   * @return {typeof __config[key]} the value associated with the key in the config
   */
  get: (key: keyof typeof __config) => {
    const value = __config[key]
    if (!value) {
      throw new Error(`Missing config: ${key as string}`)
    }
    return value as (typeof __config)[typeof key]
  },
  /**
   * Validates the core configuration object.
   * Throws an error if any required environment variables are missing.
   */
  validateConfig: () => {
    const errors: string[] = []

    // Required categories and their keys
    const schema = {
      SERVER: ['NODE_ENV', 'PORT', 'REQUEST_TIMEOUT'],
      APP: ['API_VERSION'],
      DOC: ['DOC_API_VERSION', 'DOC_USERNAME', 'DOC_PASSWORD'],
      SECURITY: ['SALT', 'JWT_SECRET_TOKEN', 'APP_SECRET', 'COOKIE_SECRET', 'SESSION_SECRET'],
      DATABASE: ['DATABASE_URL', 'DB_NAME', 'DB_HOST', 'DB_USER', 'DB_PASS']
    }

    for (const [category, keys] of Object.entries(schema)) {
      const configCategory = (__CONFIG__ as any)[category]
      if (!configCategory) {
        errors.push(`Missing config category: ${category}`)
        continue
      }

      for (const key of keys) {
        const value = configCategory[key]
        if (value === undefined || value === 'undefined' || value === '') {
          errors.push(`Missing required environment variable: ${category}.${key}`)
        }
      }
    }

    // Dynamic validation for all top-level keys (Global Configs)
    const categoryKeys = Object.keys(schema)
    for (const key of Object.keys(__CONFIG__)) {
      if (!categoryKeys.includes(key) && typeof (__CONFIG__ as any)[key] !== 'object') {
        const value = (__CONFIG__ as any)[key]
        if (value === undefined || value === 'undefined' || value === '') {
          errors.push(`Missing required global environment variable: ${key}`)
        }
      }
    }

    if (errors.length > 0) {
      AppLogger.error('❌ Configuration Validation Failed')
      errors.forEach((err) => AppLogger.error(`  - ${err}`))
      AppLogger.error('Please check your .env file.')
      process.exit(1)
    }
    AppLogger.info('✅ Env Configuration validation passed')
  }
}

export const __CONFIG__ = Object.freeze(__config)
