import { Request, Response, NextFunction } from 'express';

// Custom error class — throw this anywhere in the app
export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

// Async wrapper — eliminates try/catch in every controller
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
}

// Global error handler — must be registered last
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  // Known operational error
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message });
  }

  // Zod validation error
  if (
    err instanceof Error &&
    err.constructor.name === 'ZodError' &&
    'errors' in err
  ) {
    return res.status(422).json({
      error: 'Validation failed',
      details: (err as any).errors,
    });
  }

  // PostgreSQL unique constraint
  if ((err as any)?.code === '23505') {
    return res.status(409).json({ error: 'Resource already exists' });
  }

  // Unexpected error — log and hide details in production
  console.error('[ERROR]', err);
  return res.status(500).json({ error: 'Internal server error' });
}
