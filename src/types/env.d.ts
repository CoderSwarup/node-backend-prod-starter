export interface EnvConfig {
  NODE_ENV: 'DEVELOPMENT' | 'TESTING' | 'STAGING' | 'PRODUCTION'
  REQUEST_TIMEOUT: string
  IS_PRODUCTION: boolean
  IS_DEVELOPMENT: boolean
  IS_TEST: boolean

  APP_ENV: 'DEVELOPMENT' | 'TESTING' | 'STAGING' | 'PRODUCTION'
  APP_PORT: string
  APP_DOMAIN: string
  API_VERSION: string
  ALLOWED_PRIMARY_DOMAINS: string
  ALLOWED_ORIGINS: string

  API_TITLE: string
  API_DESCRIPTION: string
  DOC_API_VERSION: string
  DOC_USERNAME: string
  DOC_PASSWORD: string

  SALT: string
  JWT_SECRET_TOKEN: string
  APP_SECRET: string
  COOKIE_SECRET: string
  SESSION_SECRET: string
  RATE_LIMIT_WINDOW_MS: string
  RATE_LIMIT_MAX: string
  JWT_EXPIRES_IN: string
  JWT_ISSUER: string

  DB_DIALECT: 'postgres' | 'mysql' | 'sqlite'
  DATABASE_URL: string
  DB_NAME: string
  DB_HOST: string
  DB_USER: string
  DB_PASS: string
  DB_PORT: string
  DB_LOGGING: string
  DB_POOL_MIN: string
  DB_POOL_MAX: string

  CACHE_ENBALED: string
  CACHE_HOST: string
  CACHE_PORT: string

  LOG_LEVEL: 'debug' | 'info' | 'warn' | 'error' | 'verbose' | 'silly'
  LOG_TO_FILE: 'true' | 'false'
  LOG_FILE_PATH: string
  LOKI_URL: string

  DASHY_URL: string
}
