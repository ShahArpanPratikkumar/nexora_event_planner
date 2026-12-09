import type { Request, Response, NextFunction } from 'express';
import { verifySessionToken, type SessionTokenPayload } from './security.ts';

export interface AuthenticatedRequest extends Request {
  user?: SessionTokenPayload;
  rawToken?: string;
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
    if (token) return token;
  }
  // Allow query token strictly on SSE stream endpoints where EventSource cannot set custom headers
  if (req.method === 'GET' && typeof req.query.token === 'string' && req.query.token.trim()) {
    return req.query.token.trim();
  }
  return null;
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({
      success: false,
      error: 'Authentication required. Please sign in to continue.',
    });
    return;
  }
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({
      success: false,
      error: 'Your session has expired or is invalid. Please sign in again.',
    });
    return;
  }
  req.user = payload;
  req.rawToken = token;
  next();
}
