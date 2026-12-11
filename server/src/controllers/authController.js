import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import * as authService from '../services/authService.js';

export const register = asyncHandler(async (req, res) => {
  const session = await authService.registerUser(req.body);
  sendSuccess(res, session, 'Account created', 201);
});

export const login = asyncHandler(async (req, res) => {
  const session = await authService.loginUser(req.body);
  sendSuccess(res, session, 'Logged in');
});

export const logout = asyncHandler(async (req, res) => {
  sendSuccess(res, null, 'Logged out');
});

export const getMe = asyncHandler(async (req, res) => {
  sendSuccess(res, { user: req.user });
});

export const updateMe = asyncHandler(async (req, res) => {
  const user = await authService.updateProfile(req.user, req.body);
  sendSuccess(res, { user }, 'Profile updated');
});

export const changePassword = asyncHandler(async (req, res) => {
  await authService.changePassword(req.user, req.body);
  sendSuccess(res, null, 'Password changed');
});

export const forgotPassword = asyncHandler(async (req, res) => {
  await authService.requestPasswordReset(req.body);
  sendSuccess(res, null, 'If an account exists for this email, a reset link has been sent');
});

export const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPassword(req.body);
  sendSuccess(res, null, 'Password has been reset');
});
