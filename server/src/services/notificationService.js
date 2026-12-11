import { Notification } from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
import { buildPagination } from './productQuery.js';

export const listNotifications = async (user, { page, limit }) => {
  const filter = { user: user._id };
  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ user: user._id, readAt: null })
  ]);
  return {
    items,
    unreadCount,
    pagination: buildPagination({ page, limit }, total)
  };
};

export const markAsRead = async (user, id) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: id, user: user._id },
    { $set: { readAt: new Date() } },
    { new: true }
  );
  if (!notification) throw ApiError.notFound('Notification not found');
  return notification;
};

export const markAllAsRead = async (user) => {
  await Notification.updateMany({ user: user._id, readAt: null }, { $set: { readAt: new Date() } });
};
