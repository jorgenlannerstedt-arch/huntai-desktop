import { RequestHandler } from 'express';
import { adminAuth } from './firebase-admin';
import { storage } from './storage';

export const verifyFirebaseToken: RequestHandler = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'No token provided' });
    }

    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await adminAuth.verifyIdToken(token);
    
    // Ensure user exists in database
    let user = await storage.getUser(decodedToken.uid);
    if (!user) {
      // Create user if doesn't exist
      user = await storage.upsertUser({
        id: decodedToken.uid,
        email: decodedToken.email || null,
        firstName: decodedToken.name?.split(' ')[0] || null,
        lastName: decodedToken.name?.split(' ').slice(1).join(' ') || null,
        profileImageUrl: decodedToken.picture || null,
      });
    }

    // Attach user info to request
    (req as any).user = { 
      uid: decodedToken.uid, 
      email: decodedToken.email,
      dbUser: user 
    };
    
    next();
  } catch (error) {
    console.error('Firebase token verification failed:', error);
    return res.status(401).json({ message: 'Invalid token' });
  }
};

export const requireAuth: RequestHandler = (req, res, next) => {
  if (!(req as any).user) {
    return res.status(401).json({ message: 'Authentication required' });
  }
  next();
};

export const requireAdmin: RequestHandler = (req, res, next) => {
  const user = (req as any).user?.dbUser;
  if (!user?.isAdmin) {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
};