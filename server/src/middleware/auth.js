import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

export function signTokens(user) {
  const payload = { sub: user._id.toString(), role: user.role };
  const accessToken = jwt.sign(payload, env.jwtAccessSecret, {
    expiresIn: env.jwtAccessExpiresIn,
  });
  const refreshToken = jwt.sign(payload, env.jwtRefreshSecret, {
    expiresIn: env.jwtRefreshExpiresIn,
  });
  return { accessToken, refreshToken };
}

export function setAuthCookies(res, accessToken, refreshToken) {
  const common = {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: 'lax',
    path: '/',
  };
  res.cookie('openshelf_access', accessToken, {
    ...common,
    maxAge: 15 * 60 * 1000,
  });
  res.cookie('openshelf_refresh', refreshToken, {
    ...common,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookies(res) {
  const common = {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: 'lax',
    path: '/',
  };
  res.clearCookie('openshelf_access', common);
  res.clearCookie('openshelf_refresh', common);
}

async function resolveUserFromToken(token) {
  if (!token) return null;
  const decoded = jwt.verify(token, env.jwtAccessSecret);
  const user = await User.findById(decoded.sub).select('-passwordHash');
  if (!user || user.suspended) return null;
  return user;
}

export async function authenticate(req, _res, next) {
  try {
    const token =
      req.cookies?.openshelf_access ||
      (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : null);

    if (!token) {
      return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    }

    const user = await resolveUserFromToken(token);
    if (!user) {
      return next(new AppError('Account not found or suspended', 401, 'UNAUTHORIZED'));
    }
    req.user = user;
    next();
  } catch (err) {
    next(new AppError('Invalid or expired session', 401, 'INVALID_TOKEN'));
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    const token =
      req.cookies?.openshelf_access ||
      (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : null);
    if (token) {
      req.user = await resolveUserFromToken(token);
    }
  } catch {
    req.user = null;
  }
  next();
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError('Insufficient permissions', 403, 'FORBIDDEN'));
    }
    next();
  };
}
