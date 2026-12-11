import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import * as dashboardService from '../services/dashboardService.js';

export const customer = asyncHandler(async (req, res) => {
  const data = await dashboardService.getCustomerDashboard(req.user);
  sendSuccess(res, data);
});

export const owner = asyncHandler(async (req, res) => {
  const data = await dashboardService.getOwnerDashboard(req.user);
  sendSuccess(res, data);
});

export const transactions = asyncHandler(async (req, res) => {
  const { items, pagination } = await dashboardService.listMyTransactions(req.user, req.query);
  sendSuccess(res, { transactions: items }, 'Transactions retrieved', 200, pagination);
});
