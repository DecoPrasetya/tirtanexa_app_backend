import { Response } from 'express';

export class ApiError extends Error {
  public statusCode: number;
  public errors: unknown[] | null;

  constructor(statusCode: number, message: string, errors: unknown[] | null = null) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.name = 'ApiError';
  }
}

interface SuccessResponseData {
  success: true;
  message: string;
  data?: unknown;
}

interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function successResponse(
  res: Response,
  data: unknown = null,
  message: string = 'Berhasil',
  statusCode: number = 200
): Response {
  const response: SuccessResponseData = {
    success: true,
    message,
  };

  if (data !== null) {
    response.data = data;
  }

  return res.status(statusCode).json(response);
}

export function paginatedResponse(
  res: Response,
  data: unknown,
  total: number,
  page: number,
  limit: number,
  message: string = 'Berhasil'
): Response {
  const pagination: PaginationMeta = {
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };

  return res.status(200).json({
    success: true,
    message,
    data,
    pagination,
  });
}
