import { Router } from 'express';
import * as controller from '../controllers/dashboardController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { paginationQuerySchema } from '../validators/reviewValidators.js';

const router = Router();

router.use(authenticate);
router.get('/customer', controller.customer);
router.get('/owner', authorize('owner'), controller.owner);
router.get('/transactions', validate(paginationQuerySchema, 'query'), controller.transactions);

export default router;
