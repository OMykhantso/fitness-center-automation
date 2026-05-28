import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../types';
import { verifyToken } from '../utils/jwt';

export const authenticate = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing or invalid token' });
    }

    const token = authHeader.slice(7);
    const payload = verifyToken(token);

    if (!payload) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    req.userId = payload.userId;
    req.userRole = payload.role;

    next();
  } catch (error) {
    console.error('❌ Auth exception:', error);
    res.status(401).json({ error: 'Authentication failed' });
  }
};

// Alias for consistency
export const authenticateToken = authenticate;

export const authorize = (roles: string[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.userRole || !roles.includes(req.userRole)) {
      return res.status(403).json({ error: 'Forbidden: insufficient permissions' });
    }
    next();
  };
};

export const isAdmin = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  if (req.userRole !== 'ADMIN') {
    return res.status(403).json({ error: 'Forbidden: admin access required' });
  }
  next();
};

export const isTrainer = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  if (req.userRole !== 'TRAINER') {
    return res.status(403).json({ error: 'Forbidden: trainer access required' });
  }
  next();
};
