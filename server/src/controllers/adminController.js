import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import * as adminService from '../services/adminService.js';

export const stats = asyncHandler(async (req, res) => {
  const data = await adminService.getPlatformStats();
  sendSuccess(res, data);
});

export const listUsers = asyncHandler(async (req, res) => {
  const { items, pagination } = await adminService.listUsers(req.query);
  sendSuccess(res, { users: items }, 'Users retrieved', 200, pagination);
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await adminService.updateUserStatus(req.user, req.params.id, req.body);
  sendSuccess(res, { user }, 'User status updated');
});

export const verifyOwner = asyncHandler(async (req, res) => {
  const user = await adminService.verifyOwner(req.user, req.params.id, req.body);
  sendSuccess(res, { user }, 'Owner verification updated');
});

export const listBookings = asyncHandler(async (req, res) => {
  const { items, pagination } = await adminService.listAllBookings(req.query);
  sendSuccess(res, { bookings: items }, 'Bookings retrieved', 200, pagination);
});

export const listDisputes = asyncHandler(async (req, res) => {
  const { items, pagination } = await adminService.listDisputes(req.query);
  sendSuccess(res, { disputes: items }, 'Disputes retrieved', 200, pagination);
});

export const resolveDispute = asyncHandler(async (req, res) => {
  const dispute = await adminService.resolveDispute(req.user, req.params.id, req.body);
  sendSuccess(res, { dispute }, 'Dispute updated');
});

export const listReports = asyncHandler(async (req, res) => {
  const { items, pagination } = await adminService.listReports(req.query);
  sendSuccess(res, { reports: items }, 'Reports retrieved', 200, pagination);
});

export const reviewReport = asyncHandler(async (req, res) => {
  const report = await adminService.reviewReport(req.user, req.params.id, req.body);
  sendSuccess(res, { report }, 'Report reviewed');
});
