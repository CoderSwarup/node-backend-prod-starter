import { NotFoundError } from '../core/errors/AppError.js'
import { Request, Response, NextFunction } from 'express'

export function notFoundHandler() {
  return (req: Request, _: Response, next: NextFunction) => {
    next(new NotFoundError(`Route ${req.method} ${req.path}`))
  }
}
