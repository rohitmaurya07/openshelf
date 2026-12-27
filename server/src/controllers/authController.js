import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import axios from 'axios';
import { User } from '../models/User.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { signTokens, setAuthCookies, clearAuthCookies } from '../middleware/auth.js';
import { sendEmail } from '../services/emailService.js';

function publicUserShape(user) {
  return {
    _id: user._id,
    name: user.name,
    username: user.username,
    email: user.email,
    avatar: user.avatar,
    bio: user.bio,
    role: user.role,
    emailVerified: user.emailVerified,
    privacySettings: user.privacySettings,
    createdAt: user.createdAt,
  };
}

export const register = asyncHandler(async (req, res) => {
  const { name, username, email, password } = req.body;

  const existing = await User.findOne({ $or: [{ email }, { username }] });
  if (existing) {
    throw new AppError(
      existing.email === email ? 'Email is already registered' : 'Username is already taken',
      409,
      'USER_EXISTS'
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const emailVerificationToken = crypto.randomBytes(24).toString('hex');

  const user = await User.create({
    name,
    username,
    email,
    passwordHash,
    emailVerificationToken,
  });

  await sendEmail({
    to: email,
    subject: 'Welcome to OpenShelf — Verify your email',
    text: `Verify your OpenShelf account: ${env.clientUrl}/verify-email?token=${emailVerificationToken}`,
  });

  const { accessToken, refreshToken } = signTokens(user);
  setAuthCookies(res, accessToken, refreshToken);

  res.status(201).json({
    success: true,
    user: publicUserShape(user),
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !user.passwordHash) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }
  if (user.suspended) {
    throw new AppError('This account has been suspended', 403, 'ACCOUNT_SUSPENDED');
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const { accessToken, refreshToken } = signTokens(user);
  setAuthCookies(res, accessToken, refreshToken);

  res.json({
    success: true,
    user: publicUserShape(user),
  });
});

export const logout = asyncHandler(async (_req, res) => {
  clearAuthCookies(res);
  res.json({ success: true, message: 'Signed out' });
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.openshelf_refresh;
  if (!token) {
    throw new AppError('Refresh token missing', 401, 'NO_REFRESH_TOKEN');
  }

  const decoded = jwt.verify(token, env.jwtRefreshSecret);
  const user = await User.findById(decoded.sub);
  if (!user || user.suspended) {
    clearAuthCookies(res);
    throw new AppError('Session invalid', 401, 'INVALID_SESSION');
  }

  const { accessToken, refreshToken } = signTokens(user);
  setAuthCookies(res, accessToken, refreshToken);

  res.json({ success: true, user: publicUserShape(user) });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ success: true, user: publicUserShape(req.user) });
});

export const googleAuth = asyncHandler(async (req, res) => {
  if (!env.googleClientId) {
    throw new AppError('Google OAuth is not configured on this server', 501, 'GOOGLE_NOT_CONFIGURED');
  }

  const { idToken } = req.body;
  let tokenInfo;
  try {
    const resp = await axios.get(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`, {
      timeout: 5000,
    });
    tokenInfo = resp.data;
  } catch {
    throw new AppError('Invalid Google ID token', 401, 'INVALID_GOOGLE_TOKEN');
  }

  if (tokenInfo.aud !== env.googleClientId || tokenInfo.email_verified !== 'true') {
    throw new AppError('Google token verification failed', 401, 'INVALID_GOOGLE_TOKEN');
  }

  const email = String(tokenInfo.email).toLowerCase();
  let user = await User.findOne({ $or: [{ googleId: tokenInfo.sub }, { email }] });

  if (!user) {
    const baseUsername = email.split('@')[0].replace(/[^a-z0-9_-]/g, '').slice(0, 20) || 'reader';
    const suffix = crypto.randomBytes(2).toString('hex');
    user = await User.create({
      name: tokenInfo.name || baseUsername,
      username: `${baseUsername}-${suffix}`,
      email,
      googleId: tokenInfo.sub,
      avatar: tokenInfo.picture || '',
      emailVerified: true,
    });
  } else if (!user.googleId) {
    user.googleId = tokenInfo.sub;
    user.emailVerified = true;
    await user.save();
  }

  if (user.suspended) {
    throw new AppError('This account has been suspended', 403, 'ACCOUNT_SUSPENDED');
  }

  const { accessToken, refreshToken } = signTokens(user);
  setAuthCookies(res, accessToken, refreshToken);

  res.json({ success: true, user: publicUserShape(user) });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });

  if (user) {
    const rawToken = crypto.randomBytes(24).toString('hex');
    const hashed = crypto.createHash('sha256').update(rawToken).digest('hex');
    user.resetPasswordToken = hashed;
    user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
    await user.save();

    await sendEmail({
      to: user.email,
      subject: 'OpenShelf Password Reset',
      text: `Reset your OpenShelf password: ${env.clientUrl}/reset-password?token=${rawToken}`,
    });
  }

  res.json({
    success: true,
    message: 'If an account matches that email, a password reset link has been sent.',
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const hashed = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashed,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+passwordHash +resetPasswordToken +resetPasswordExpires');

  if (!user) {
    throw new AppError('Password reset token is invalid or expired', 400, 'INVALID_RESET_TOKEN');
  }

  user.passwordHash = await bcrypt.hash(password, 12);
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  res.json({ success: true, message: 'Password updated. You can now sign in.' });
});
