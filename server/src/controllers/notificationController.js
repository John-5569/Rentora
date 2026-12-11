import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import * as notificationService from '../services/notificationService.js';

export const list = asyncHandler(async (req, res) => {
  const { items, unreadCount, pagination } = await notificationService.listNotifications(req.user, req.query);
  sendSuccess(res, { notifications: items, unreadCount }, 'Notifications retrieved', 200, pagination);
});

export const markRead = asyncHandler(async (req, res) => {
  const notification = await notificationService.markAsRead(req.user, req.params.id);
  sendSuccess(res, { notification }, 'Notification marked as read');
});

export const markAllRead = asyncHandler(async (req, res) => {
  await notificationService.markAllAsRead(req.user);
  sendSuccess(res, null, 'All notifications marked as read');
});
