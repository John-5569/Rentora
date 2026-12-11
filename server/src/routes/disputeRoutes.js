import { Router } from 'express';
import * as controller from '../controllers/disputeController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createDisputeSchema } from '../validators/disputeValidators.js';
import { paginationQuerySchema } from '../validators/reviewValidators.js';

const router = Router();

router.use(authenticate);
router.get('/mine', validate(paginationQuerySchema, 'query'), controller.listMine);
router.post('/', validate(createDisputeSchema), controller.create);

export default router;
