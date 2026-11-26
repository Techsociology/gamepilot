import type { NextFunction, Request, RequestHandler, Response } from 'express'
import type { ZodTypeAny, z } from 'zod'

export class HttpError extends Error {
  constructor(public status: number, message: string, public code?: string) { super(message) }
}

/** Forward async errors to errorHandler. */
export const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => unknown): RequestHandler =>
  (req, res, next) => {
    try {
      const out = fn(req, res, next) as Promise<unknown> | undefined
      if (out && typeof (out as Promise<unknown>).catch === 'function') (out as Promise<unknown>).catch(next)
    } catch (e) { next(e) }
  }

export function validate<S extends ZodTypeAny>(schema: S, body: unknown): z.infer<S> {
  const r = schema.safeParse(body)
  if (!r.success) throw new HttpError(400, r.error.issues.map(i => i.message).join('; '), 'invalid_input')
  return r.data
}

export const isUniqueViolation = (e: any): boolean =>
  typeof e?.code === 'string' && e.code.startsWith('SQLITE_CONSTRAINT')

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message, ...(err.code ? { code: err.code } : {}) })
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON body.', code: 'invalid_json' })
  if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'Request body is too large.', code: 'body_too_large' })
  if (isUniqueViolation(err)) return res.status(409).json({ error: 'That value is already in use.', code: 'value_in_use' })
  console.error('[error]', err)
  res.status(500).json({ error: 'Internal server error.', code: 'server_error' })
}
