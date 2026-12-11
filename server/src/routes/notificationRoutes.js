import { Router } from 'express';
import * as controller from '../controllers/notificationController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validators/commonValidators.js';
import { paginationQuerySchema } from '../validators/reviewValidators.js';

const router = Router();

router.use(authenticate);
router.get('/', validate(paginationQuerySchema, 'query'), controller.list);
router.patch('/read-all', controller.markAllRead);
router.patch('/:id/read', validate(idParamSchema, 'params'), controller.markRead);

export default router;
