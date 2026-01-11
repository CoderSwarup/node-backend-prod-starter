import dotenv from 'dotenv'
import path from 'path'
import fs from 'fs'
import { defineConfig } from 'prisma/config'

const prismaEnv = process.env.PRISMA_ENV
let envFile = '.env'

if (prismaEnv === 'development') {
  envFile = '.env.development'
} else if (prismaEnv === 'production') {
  envFile = '.env.production'
}

const envPath = path.resolve(process.cwd(), envFile)

if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath })
} else {
  dotenv.config()
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations'
  },
  datasource: {
    url: process.env['DATABASE_URL']
  }
})
