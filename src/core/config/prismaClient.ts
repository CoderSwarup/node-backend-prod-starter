import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient as GeneratedPrismaClient } from '../../generated/prisma/client.js'
import { __CONFIG__ } from './index.js'
import pg from 'pg'

const { Pool } = pg

// Create a pg Pool instance
const pool = new Pool({
  connectionString: __CONFIG__.DATABASE.DATABASE_URL,
  host: __CONFIG__.DATABASE.DB_HOST || 'localhost',
  port: __CONFIG__.DATABASE.DB_PORT,
  user: __CONFIG__.DATABASE.DB_USER,
  password: __CONFIG__.DATABASE.DB_PASS,
  database: __CONFIG__.DATABASE.DB_NAME,
  min: __CONFIG__.DATABASE.DB_POOL_MIN,
  max: __CONFIG__.DATABASE.DB_POOL_MAX
})

const adapter = new PrismaPg(pool)
const prismaClient = new GeneratedPrismaClient({ adapter })

export { prismaClient }
