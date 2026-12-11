import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import * as messageService from '../services/messageService.js';

export const listConversations = asyncHandler(async (req, res) => {
  const conversations = await messageService.listConversations(req.user);
  sendSuccess(res, { conversations });
});

export const startConversation = asyncHandler(async (req, res) => {
  const conversation = await messageService.startOrGetConversation(req.user, req.body);
  sendSuccess(res, { conversation }, 'Conversation ready', 201);
});

export const getMessages = asyncHandler(async (req, res) => {
  const { conversation, items, pagination } = await messageService.getConversationMessages(
    req.user,
    req.params.id,
    req.query
  );
  sendSuccess(res, { conversation, messages: items }, 'Messages retrieved', 200, pagination);
});

export const send = asyncHandler(async (req, res) => {
  const message = await messageService.sendMessage(req.user, req.params.id, req.body);
  sendSuccess(res, { message }, 'Message sent', 201);
});
