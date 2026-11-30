import type { Request, Response, NextFunction } from 'express';
import { verifyAuthToken, type AuthPayload } from '../utils/auth.js';
import { prisma } from '../lib/prisma.js';

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthPayload & { name: string };
    }
  }
}

function extractToken(req: Request): string | null {
  const cookieToken = req.cookies?.cuet_token;
  if (typeof cookieToken === 'string' && cookieToken.length > 0) {
    return cookieToken;
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = extractToken(req);
    if (!token) {
      res.status(401).json({ error: 'Authentication required. Please log in.' });
      return;
    }

    const payload = verifyAuthToken(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, email: true, role: true, name: true },
    });

    if (!user) {
      res.status(401).json({ error: 'Session expired or user no longer exists.' });
      return;
    }

    req.authUser = {
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (req.authUser.role !== 'ADMIN') {
    res.status(403).json({ error: 'Admin access required for content management.' });
    return;
  }
  next();
}
