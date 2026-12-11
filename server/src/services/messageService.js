import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { User } from '../models/User.js';
import { Product } from '../models/Product.js';
import { Notification } from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
import { buildPagination } from './productQuery.js';

const CONVERSATION_POPULATE = [
  { path: 'participants', select: 'name avatarUrl ownerVerified' },
  { path: 'product', select: 'title images pricing' }
];

const findConversationAndAuthorize = async (conversationId, userId) => {
  const conversation = await Conversation.findById(conversationId).populate(CONVERSATION_POPULATE);
  if (!conversation) throw ApiError.notFound('Conversation not found');
  const isParticipant = conversation.participants.some((p) => String(p._id || p) === String(userId));
  if (!isParticipant) throw ApiError.forbidden('You do not have access to this conversation');
  return conversation;
};

export const startOrGetConversation = async (user, { recipientId, productId, initialMessage }) => {
  if (String(recipientId) === String(user._id)) {
    throw ApiError.badRequest('You cannot start a conversation with yourself');
  }

  const recipient = await User.findOne({ _id: recipientId, status: 'active' });
  if (!recipient) throw ApiError.notFound('Recipient account not found');

  if (productId) {
    const product = await Product.findById(productId);
    if (!product) throw ApiError.notFound('Product not found');
  }

  const query = {
    participants: { $all: [user._id, recipientId] }
  };
  if (productId) {
    query.product = productId;
  } else {
    query.product = { $exists: false };
  }

  let conversation = await Conversation.findOne(query);
  if (!conversation) {
    conversation = await Conversation.create({
      participants: [user._id, recipientId],
      ...(productId ? { product: productId } : {})
    });
  }

  if (initialMessage) {
    await sendMessage(user, conversation._id, { body: initialMessage });
  }

  return Conversation.findById(conversation._id).populate(CONVERSATION_POPULATE);
};

export const listConversations = async (user) => {
  const conversations = await Conversation.find({ participants: user._id })
    .populate(CONVERSATION_POPULATE)
    .sort({ lastMessageAt: -1, updatedAt: -1 });

  const unreadAgg = await Message.aggregate([
    {
      $match: {
        conversation: { $in: conversations.map((c) => c._id) },
        sender: { $ne: user._id },
        readAt: null
      }
    },
    { $group: { _id: '$conversation', count: { $sum: 1 } } }
  ]);
  const unreadMap = new Map(unreadAgg.map((item) => [String(item._id), item.count]));

  return conversations.map((conversation) => {
    const json = conversation.toJSON();
    json.unreadCount = unreadMap.get(json.id) || 0;
    return json;
  });
};

export const getConversationMessages = async (user, conversationId, { page = 1, limit = 50 }) => {
  const conversation = await findConversationAndAuthorize(conversationId, user._id);

  await Message.updateMany(
    { conversation: conversation._id, sender: { $ne: user._id }, readAt: null },
    { $set: { readAt: new Date() } }
  );

  const filter = { conversation: conversation._id };
  const [itemsDesc, total] = await Promise.all([
    Message.find(filter)
      .populate('sender', 'name avatarUrl')
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Message.countDocuments(filter)
  ]);

  return { conversation, items: itemsDesc.reverse(), pagination: buildPagination({ page, limit }, total) };
};

export const sendMessage = async (user, conversationId, { body }) => {
  const conversation = await findConversationAndAuthorize(conversationId, user._id);

  const message = await Message.create({
    conversation: conversation._id,
    sender: user._id,
    body
  });

  conversation.lastMessage = body.slice(0, 200);
  conversation.lastMessageAt = new Date();
  await conversation.save();

  const recipient = conversation.participants.find((p) => String(p._id || p) !== String(user._id));
  if (recipient) {
    await Notification.create({
      user: recipient._id || recipient,
      type: 'new_message',
      title: `New message from ${user.name}`,
      message: body.slice(0, 120),
      link: `/messages/${conversation._id}`
    });
  }

  return Message.findById(message._id).populate('sender', 'name avatarUrl');
};
