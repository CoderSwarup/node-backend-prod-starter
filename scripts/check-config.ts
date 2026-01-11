import 'dotenv/config'
import chalk from 'chalk'
import { __CONFIG__ } from '../src/core/config/index.js'

/**
 * Validates the application configuration and logs the status of each variable.
 */
async function validateConfig() {
  console.log(chalk.bold.cyan('\n🔍 Environment Configuration Validation\n'))

  let hasErrors = false
  let hasWarnings = false

  const categories = [
    { name: 'SERVER', data: __CONFIG__.SERVER },
    { name: 'APP', data: __CONFIG__.APP },
    { name: 'DOC', data: __CONFIG__.DOC },
    { name: 'SECURITY', data: __CONFIG__.SECURITY },
    { name: 'DATABASE', data: __CONFIG__.DATABASE },
    { name: 'CACHE', data: __CONFIG__.CACHE },
    { name: 'LOGGING', data: __CONFIG__.LOGGING }
  ]

  const categoryNames = categories.map((c) => c.name)
  const globalKeys = Object.keys(__CONFIG__).filter((key) => !categoryNames.includes(key) && typeof (__CONFIG__ as any)[key] !== 'object')

  const sensitiveKeys = ['SALT', 'JWT_SECRET_TOKEN', 'APP_SECRET', 'COOKIE_SECRET', 'SESSION_SECRET', 'DB_PASS', 'DATABASE_URL']

  for (const category of categories) {
    console.log(chalk.bold.white(`─── ${category.name} ───`))

    if (!category.data) {
      console.log(chalk.red(`  FAIL: Category ${category.name} is missing or undefined.`))
      hasErrors = true
      continue
    }

    for (const [key, value] of Object.entries(category.data)) {
      const isSensitive = sensitiveKeys.includes(key)
      const displayValue = isSensitive ? (value ? '********' : chalk.red('MISSING')) : value !== undefined ? value : chalk.yellow('UNDEFINED')

      let statusIcon = chalk.green('✔')
      let label = chalk.white(key)

      if (value === undefined || value === 'undefined' || value === '') {
        statusIcon = chalk.red('✘')
        label = chalk.red(key)
        hasErrors = true
      } else if (value === null) {
        statusIcon = chalk.yellow('⚠')
        label = chalk.yellow(key)
        hasWarnings = true
      }

      console.log(`  ${statusIcon} ${label.padEnd(25)} : ${displayValue}`)
    }
    console.log()
  }

  // Handle Dynamic Global keys
  if (globalKeys.length > 0) {
    console.log(chalk.bold.white(`─── GLOBAL ───`))
    for (const key of globalKeys) {
      const value = (__CONFIG__ as any)[key]
      const isSensitive = sensitiveKeys.includes(key)
      const displayValue = isSensitive ? (value ? '********' : chalk.red('MISSING')) : value !== undefined ? value : chalk.yellow('UNDEFINED')

      let statusIcon = chalk.green('✔')
      let label = chalk.white(key)

      if (value === undefined || value === 'undefined' || value === '') {
        statusIcon = chalk.red('✘')
        label = chalk.red(key)
        hasErrors = true
      }

      console.log(`  ${statusIcon} ${label.padEnd(25)} : ${displayValue}`)
    }
    console.log()
  }

  console.log(chalk.bold.white('─'.repeat(50)))

  if (hasErrors) {
    console.log(chalk.bold.red('\n❌ Validation Failed: Some required environment variables are missing or invalid.\n'))
    process.exit(1)
  } else if (hasWarnings) {
    console.log(chalk.bold.yellow('\n⚠ Validation Passed with Warnings: Some optional variables are missing.\n'))
  } else {
    console.log(chalk.bold.green('\n✅ Validation Successful: All environment variables are correctly configured.\n'))
  }
}

validateConfig().catch((err) => {
  console.error(chalk.red('An unexpected error occurred during validation:'), err)
  process.exit(1)
})
