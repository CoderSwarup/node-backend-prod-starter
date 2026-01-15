import { prismaClient } from '../src/core/config/prismaClient.js'

async function diag() {
  try {
    console.log('Testing database connection...')
    await prismaClient.$connect()
    console.log('Connected.')

    console.log('Testing SELECT 1...')
    const result: any = await prismaClient.$queryRaw`SELECT 1 as result`
    console.log('SELECT 1 result:', result)

    console.log('Querying tables...')
    try {
      const tables: any[] = await prismaClient.$queryRaw`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public'
      `
      console.log('Tables in "public" schema:')
      tables.forEach((t) => console.log(`- ${t.table_name}`))

      if (tables.some((t) => t.table_name === 'users')) {
        console.log('Checking "users" table columns...')
        const columns: any[] = await prismaClient.$queryRaw`
          SELECT column_name, data_type 
          FROM information_schema.columns 
          WHERE table_name = 'users'
        `
        columns.forEach((c) => console.log(`  - ${c.column_name} (${c.data_type})`))
      } else {
        console.log('!!! "users" table NOT FOUND !!!')
      }
    } catch (queryError: any) {
      console.error('Query failed:', queryError.message)
      if (queryError.cause) {
        console.error('Cause:', JSON.stringify(queryError.cause, null, 2))
      }
      // Try listing tables via SQL query instead of queryRaw if possible
      // Actually queryRaw IS SQL query.
    }

    await prismaClient.$disconnect()
  } catch (error: any) {
    console.error('Diagnostic failed:', error.message)
    if (error.cause) {
      console.error('Cause:', JSON.stringify(error.cause, null, 2))
    }
  }
}

diag()
