import { User } from '../models/User.js';
import { AuditLog } from '../models/AuditLog.js';
import { ApiError } from '../utils/ApiError.js';
import { generateResetToken, hashResetToken, signAccessToken } from '../utils/token.js';
import { sendMail } from '../integrations/mailer.js';
import { env } from '../config/env.js';

const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;

const issueSession = (user) => ({ user, token: signAccessToken(user) });

export const registerUser = async ({ name, email, password, phone, roles }) => {
  const existing = await User.exists({ email });
  if (existing) throw ApiError.conflict('An account with this email already exists');

  const passwordHash = await User.hashPassword(password);
  const user = await User.create({ name, email, phone, roles, passwordHash });
  return issueSession(user);
};

export const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ email }).select('+passwordHash');
  const valid = user ? await user.verifyPassword(password) : false;
  if (!valid) throw ApiError.unauthorized('Invalid email or password');
  if (user.status !== 'active') throw ApiError.forbidden('Account is suspended');

  user.lastLoginAt = new Date();
  await user.save();
  return issueSession(user);
};

export const updateProfile = async (user, { addOwnerRole, ...changes }) => {
  Object.assign(user, changes);
  if (addOwnerRole && !user.roles.includes('owner')) user.roles.push('owner');
  await user.save();
  return user;
};

export const changePassword = async (user, { currentPassword, newPassword }) => {
  const account = await User.findById(user.id).select('+passwordHash');
  const valid = await account.verifyPassword(currentPassword);
  if (!valid) throw ApiError.badRequest('Current password is incorrect');
  account.passwordHash = await User.hashPassword(newPassword);
  await account.save();
};

export const requestPasswordReset = async ({ email }) => {
  const user = await User.findOne({ email });
  if (!user || user.status !== 'active') return;

  const { token, hash } = generateResetToken();
  user.passwordResetTokenHash = hash;
  user.passwordResetExpires = new Date(Date.now() + RESET_TOKEN_TTL_MS);
  await user.save();

  await sendMail({
    to: user.email,
    subject: 'Reset your Rentora password',
    text: `Reset your password: ${env.FRONTEND_URL}/reset-password?token=${token}\nThis link expires in 30 minutes.`
  });
};

export const resetPassword = async ({ token, password }) => {
  const user = await User.findOne({
    passwordResetTokenHash: hashResetToken(token),
    passwordResetExpires: { $gt: new Date() }
  }).select('+passwordResetTokenHash +passwordResetExpires');

  if (!user) throw ApiError.badRequest('Reset link is invalid or has expired');

  user.passwordHash = await User.hashPassword(password);
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  await AuditLog.create({ actor: user._id, action: 'password_reset', entityType: 'User', entityId: user._id });
};
