import { Router } from 'express';
import * as controller from '../controllers/messageController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validators/commonValidators.js';
import { messagePaginationSchema, sendMessageSchema, startConversationSchema } from '../validators/messageValidators.js';

const router = Router();

router.use(authenticate);
router.get('/conversations', controller.listConversations);
router.post('/conversations', validate(startConversationSchema), controller.startConversation);
router.get('/conversations/:id', validate(idParamSchema, 'params'), validate(messagePaginationSchema, 'query'), controller.getMessages);
router.post('/conversations/:id', validate(idParamSchema, 'params'), validate(sendMessageSchema), controller.send);

export default router;
