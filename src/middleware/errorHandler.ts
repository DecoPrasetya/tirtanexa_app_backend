import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/apiResponse';
import logger from '../utils/logger';

/**
 * Global error handling middleware
 */
export function errorHandler(
  err: Error & { code?: string; statusCode?: number },
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  // Log error
  logger.error({
    message: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
  });

  // Handle known API errors
  if (err instanceof ApiError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.errors && { errors: err.errors }),
    });
    return;
  }

  // Handle Prisma unique constraint error
  if (err.code === 'P2002') {
    res.status(409).json({
      success: false,
      message: 'Data sudah ada (duplikat).',
    });
    return;
  }

  // Handle Prisma not found error
  if (err.code === 'P2025') {
    res.status(404).json({
      success: false,
      message: 'Data tidak ditemukan.',
    });
    return;
  }

  // Handle Zod validation errors
  if (err.name === 'ZodError') {
    res.status(400).json({
      success: false,
      message: 'Validasi gagal.',
      errors: (err as any).errors?.map((e: any) => ({
        field: e.path.join('.'),
        message: e.message,
      })),
    });
    return;
  }

  // Unknown error
  const statusCode = err.statusCode || 500;
  const message = process.env.NODE_ENV === 'production'
    ? 'Terjadi kesalahan pada server.'
    : err.message;

  res.status(statusCode).json({
    success: false,
    message,
  });
}
