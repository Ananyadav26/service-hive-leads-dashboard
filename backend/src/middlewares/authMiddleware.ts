import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import { AuthRequest } from '../types';
import { CustomError } from './errorHandler';

export const protect = async (req: AuthRequest, res: Response, next: NextFunction) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    const error = new Error('Not authorized to access this route') as CustomError;
    error.statusCode = 401;
    return next(error);
  }

  try {
    const decoded: any = jwt.verify(token, process.env.JWT_SECRET as string);
    req.user = decoded;
    
    // Check if user still exists
    const user = await User.findById(decoded.id);
    if (!user) {
        const error = new Error('Not authorized to access this route') as CustomError;
        error.statusCode = 401;
        return next(error);
    }
    
    next();
  } catch (err) {
    const error = new Error('Not authorized to access this route') as CustomError;
    error.statusCode = 401;
    return next(error);
  }
};

export const authorize = (...roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      const error = new Error(`User role ${req.user?.role} is not authorized to access this route`) as CustomError;
      error.statusCode = 403;
      return next(error);
    }
    next();
  };
};
