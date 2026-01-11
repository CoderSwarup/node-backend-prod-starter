import 'dotenv/config'
import { prismaClient } from '../src/core/config/prismaClient.js'

async function main() {
  console.log('🌱 Starting database seeding...')

  // Clear existing data (optional - comment out if you want to keep existing data)
  console.log('🧹 Cleaning up existing data...')
  await prismaClient.user.deleteMany({})

  // Seed users
  console.log('👥 Creating users...')

  const users = await Promise.all([
    prismaClient.user.create({
      data: {
        email: 'admin@example.com',
        firstName: 'Admin',
        lastName: 'User',
        role: 'ADMIN',
        status: 'ACTIVE',
        password: 'hashed_password_here', // In production, use proper hashing
        isEmailVerified: true
      }
    }),
    prismaClient.user.create({
      data: {
        email: 'john.doe@example.com',
        firstName: 'John',
        lastName: 'Doe',
        role: 'USER',
        status: 'ACTIVE',
        password: 'hashed_password_here',
        isEmailVerified: true
      }
    }),
    prismaClient.user.create({
      data: {
        email: 'jane.smith@example.com',
        firstName: 'Jane',
        lastName: 'Smith',
        role: 'USER',
        status: 'ACTIVE',
        password: 'hashed_password_here',
        isEmailVerified: false
      }
    })
  ])

  console.log(`✅ Created ${users.length} users`)

  // Display created users
  users.forEach((user: any, index: number) => {
    console.log(`   ${index + 1}. ${user.email} (${user.role})`)
  })

  console.log('🎉 Seeding completed successfully!')
}

main()
  .catch((error) => {
    console.error('❌ Seeding failed:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prismaClient.$disconnect()
  })
