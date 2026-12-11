import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import * as disputeService from '../services/disputeService.js';

export const create = asyncHandler(async (req, res) => {
  const dispute = await disputeService.createDispute(req.user, req.body);
  sendSuccess(res, { dispute }, 'Dispute submitted for review', 201);
});

export const listMine = asyncHandler(async (req, res) => {
  const { items, pagination } = await disputeService.listMyDisputes(req.user, req.query);
  sendSuccess(res, { disputes: items }, 'Disputes retrieved', 200, pagination);
});
