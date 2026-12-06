import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';

export class AppError extends Error {
  statusCode: number;
  errorCode: string;

  constructor(message: string, statusCode = 500, errorCode = 'InternalServerError') {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.name = errorCode;
  }
}

export function errorHandler(
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (process.env.NODE_ENV !== 'test') {
    console.error('API Error:', err?.message || err);
  }

  // 1. Zod validation errors
  if (err instanceof ZodError) {
    const details = err.errors.map((e) => ({
      field: e.path.join('.') || 'input',
      message: e.message
    }));
    const message = details.map((d) => `${d.field}: ${d.message}`).join('; ') || 'Invalid request payload';
    res.status(400).json({
      error: 'ValidationError',
      message,
      details
    });
    return;
  }

  // 2. Prisma known request errors
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const target = Array.isArray(err.meta?.target) ? err.meta?.target.join(', ') : 'field';
      res.status(409).json({
        error: 'ConflictError',
        message: `A record with that ${target} already exists.`
      });
      return;
    }
    if (err.code === 'P2025') {
      res.status(404).json({
        error: 'NotFound',
        message: 'The requested resource was not found.'
      });
      return;
    }
    if (err.code === 'P2003') {
      res.status(400).json({
        error: 'BadRequest',
        message: 'Referenced record does not exist.'
      });
      return;
    }
  }

  // 3. Prisma initialization / DB connectivity errors
  if (
    err instanceof Prisma.PrismaClientInitializationError ||
    err?.name === 'PrismaClientInitializationError'
  ) {
    res.status(503).json({
      error: 'DatabaseUnavailable',
      message: 'Database service is unavailable. Please verify database configuration and try again.'
    });
    return;
  }

  // 4. Prisma validation errors
  if (err instanceof Prisma.PrismaClientValidationError) {
    res.status(400).json({
      error: 'ValidationError',
      message: 'Invalid data format provided.'
    });
    return;
  }

  // 5. Multer upload errors
  if (err?.name === 'MulterError') {
    const isTooLarge = err.code === 'LIMIT_FILE_SIZE';
    const msg = isTooLarge
      ? 'Uploaded file exceeds the 4 MB upload limit. Please upload a smaller file or compress/split your document.'
      : err.message || 'File upload failed.';
    res.status(isTooLarge ? 413 : 400).json({
      error: 'UploadError',
      message: msg
    });
    return;
  }

  // 6. Malformed JSON body
  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({
      error: 'BadRequest',
      message: 'Malformed JSON in request body.'
    });
    return;
  }

  const status = err.status || err.statusCode || 500;
  const message =
    status >= 500 && process.env.NODE_ENV === 'production'
      ? 'An unexpected server error occurred. Please try again.'
      : err.message || 'Internal Server Error';

  res.status(status).json({
    error: err.errorCode || err.name || 'InternalServerError',
    message,
    ...(process.env.NODE_ENV === 'development' && err.stack ? { stack: err.stack } : {})
  });
}
