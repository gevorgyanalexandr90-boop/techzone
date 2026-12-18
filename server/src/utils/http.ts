import type { NextFunction, Request, RequestHandler, Response } from 'express';

export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }

  static badRequest(msg = 'Bad request', details?: unknown) {
    return new AppError(400, msg, details);
  }
  static unauthorized(msg = 'Authentication required') {
    return new AppError(401, msg);
  }
  static forbidden(msg = 'You do not have permission to perform this action') {
    return new AppError(403, msg);
  }
  static notFound(msg = 'Resource not found') {
    return new AppError(404, msg);
  }
  static conflict(msg = 'Conflict') {
    return new AppError(409, msg);
  }
}

/** Wraps async route handlers so rejected promises reach the error middleware. */
export const asyncHandler =
  <R extends Request = Request>(fn: (req: R, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    Promise.resolve(fn(req as R, res, next)).catch(next);
  };

export const slugify = (input: string) =>
  input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 80);

export const toNumber = (d: unknown): number => (d === null || d === undefined ? 0 : Number(d));

export const round2 = (n: number) => Math.round(n * 100) / 100;
