import { createLogger, format, transports, Logger } from 'winston'
import DailyRotateFile from 'winston-daily-rotate-file'
import chalk from 'chalk'
import { format as dateFnsFormat } from 'date-fns'
import LokiTransport from 'winston-loki'
import { __CONFIG__ } from '../config/index.js'

const { combine, timestamp, printf, errors, json } = format

const LOG_DIR = 'logs'

// Console format with colors/emojis
const consoleFormat = printf(({ level, message, timestamp, stack, ...meta }) => {
  const styles: Record<string, { emoji: string; color: (msg: string) => string }> = {
    error: { emoji: '❌', color: chalk.red.bold },
    warn: { emoji: '⚠️', color: chalk.yellow.bold },
    info: { emoji: 'ℹ️', color: chalk.cyan.bold },
    http: { emoji: '🌐', color: chalk.magenta.bold },
    verbose: { emoji: '🔍', color: chalk.blue },
    debug: { emoji: '🐛', color: chalk.green },
    silly: { emoji: '🤪', color: chalk.gray }
  }
  const style = styles[level] || { emoji: '📝', color: chalk.white }

  const time = chalk.dim(timestamp)
  const lvl = style.color(level.toUpperCase().padEnd(7))
  const emoji = style.emoji

  // show metadata if available
  const metaString = meta && Object.keys(meta).length ? chalk.gray(JSON.stringify(meta)) : ''

  return `${emoji} ${time} ${lvl} ${stack || message} ${metaString}`
})

export class AppLogger {
  private static instance: Logger

  private static init(): Logger {
    if (!this.instance) {
      const transportsArray = []

      // Only log to console in DEVELOPMENT
      if (__CONFIG__.APP.APP_ENV === 'DEVELOPMENT') {
        transportsArray.push(
          new transports.Console({
            format: combine(consoleFormat)
          })
        )
      }

      // Always log to files if LOG_TO_FILE is true
      if (__CONFIG__.LOGGING.LOG_TO_FILE === 'true') {
        transportsArray.push(
          new DailyRotateFile({
            dirname: LOG_DIR,
            filename: 'app-%DATE%.json',
            datePattern: 'YYYY-MM-DD',
            maxFiles: '14d',
            maxSize: '5m',
            format: combine(json()) // structured JSON for files
          })
        )
      }

      // Loki logging (ALL environments)
      transportsArray.push(
        new LokiTransport({
          host: __CONFIG__.LOGGING.LOKI_URL,
          labels: {
            app: 'backend',
            env: __CONFIG__.APP.APP_ENV
          },
          json: true,
          batching: false,
          interval: 5,
          replaceTimestamp: true
        })
      )

      this.instance = createLogger({
        level: __CONFIG__.LOGGING.LOG_LEVEL,
        exitOnError: false,
        format: combine(
          errors({ stack: true }),
          timestamp({
            format: () => dateFnsFormat(new Date(), 'yyyy-MM-dd HH:mm:ss.SSS')
          })
        ),
        transports: transportsArray,
        exceptionHandlers: [
          new DailyRotateFile({
            dirname: LOG_DIR,
            filename: 'exceptions-%DATE%.json',
            datePattern: 'YYYY-MM-DD',
            format: combine(json())
          })
        ],
        rejectionHandlers: [
          new DailyRotateFile({
            dirname: LOG_DIR,
            filename: 'rejections-%DATE%.json',
            datePattern: 'YYYY-MM-DD',
            format: combine(json())
          })
        ]
      })
    }
    return this.instance
  }

  static get logger(): Logger {
    return this.init()
  }

  static info(msg: string, meta?: any) {
    this.logger.info(msg, meta)
  }
  static warn(msg: string, meta?: any) {
    this.logger.warn(msg, meta)
  }
  static error(msg: string | Error, meta?: any) {
    if (msg instanceof Error) {
      this.logger.error(msg.message, { ...meta, stack: msg.stack })
    } else {
      this.logger.error(msg, meta)
    }
  }
  static debug(msg: string, meta?: any) {
    this.logger.debug(msg, meta)
  }
  static verbose(msg: string, meta?: any) {
    this.logger.verbose(msg, meta)
  }
  static silly(msg: string, meta?: any) {
    this.logger.silly(msg, meta)
  }
}
