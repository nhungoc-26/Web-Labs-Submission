import type { NextFunction, Request, RequestHandler, Response } from 'express';

export interface AuthUser {
  uid: string;
  name: string;
  moderator: boolean;
}

/** Abstracted so tests can inject a fake verifier instead of hitting Firebase. */
export type TokenVerifier = (idToken: string) => Promise<AuthUser>;

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthUser;
  }
}

export function requireFirebaseAuth(verify: TokenVerifier): RequestHandler {
  return async (req: Request, res: Response, next: NextFunction) => {
    const header = req.get('authorization') ?? '';
    const match = /^Bearer\s+(.+)$/i.exec(header);
    if (!match?.[1]) {
      res.status(401).json({ error: 'Missing Bearer token' });
      return;
    }
    try {
      req.user = await verify(match[1]);
      next();
    } catch {
      res.status(401).json({ error: 'Invalid or expired token' });
    }
  };
}

export function requireUser(req: Request): AuthUser {
  if (!req.user) throw Object.assign(new Error('Unauthenticated'), { status: 401 });
  return req.user;
}
