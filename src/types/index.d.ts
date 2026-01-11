import { EnvConfig } from './env.js'

declare global {
  namespace Express {
    interface Request {
      id: string
      userId?: string
      userRole?: string
    }
  }
  namespace NodeJS {
    interface ProcessEnv extends EnvConfig {}
  }
}
