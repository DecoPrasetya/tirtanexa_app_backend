import { Request, Response, NextFunction } from 'express';
import { ZodSchema } from 'zod';
import { ApiError } from '../utils/apiResponse';

/**
 * Middleware factory to validate request body with a Zod schema
 */
export function validate(schema: ZodSchema) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (error: any) {
      if (error.name === 'ZodError') {
        const messages = error.errors
          .map((e: any) => `${e.path.join('.')}: ${e.message}`)
          .join(', ');
        return next(new ApiError(400, `Validasi gagal: ${messages}`, error.errors));
      }
      next(error);
    }
  };
}

/**
 * Middleware factory to validate query params with a Zod schema
 */
export function validateQuery(schema: ZodSchema) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      req.query = schema.parse(req.query);
      next();
    } catch (error: any) {
      if (error.name === 'ZodError') {
        const messages = error.errors
          .map((e: any) => `${e.path.join('.')}: ${e.message}`)
          .join(', ');
        return next(new ApiError(400, `Query tidak valid: ${messages}`, error.errors));
      }
      next(error);
    }
  };
}
