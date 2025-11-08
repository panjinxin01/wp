import { verifyToken } from '../utils/jwt.js';
import { findUserById } from '../models/user.js';
import { errorResponse } from '../utils/response.js';

export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return errorResponse(res, new Error('Access token required'), 'Authentication required', 401);
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    
    try {
      const decoded = verifyToken(token);
      const user = await findUserById(decoded.userId);
      
      if (!user) {
        return errorResponse(res, new Error('User not found'), 'Invalid token', 401);
      }

      req.user = {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      };
      
      next();
    } catch (jwtError) {
      return errorResponse(res, jwtError, 'Invalid or expired token', 401);
    }
  } catch (error) {
    return errorResponse(res, error, 'Authentication error', 500);
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return errorResponse(res, new Error('Authentication required'), 'Access denied', 401);
    }

    if (roles.length > 0 && !roles.includes(req.user.role)) {
      return errorResponse(res, new Error('Insufficient permissions'), 'Access denied', 403);
    }

    next();
  };
};