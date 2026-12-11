import { Router } from 'express';
import { z } from 'zod';
import * as controller from '../controllers/reviewController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { objectId } from '../validators/commonValidators.js';
import { createReviewSchema, paginationQuerySchema } from '../validators/reviewValidators.js';

const router = Router();

const productParamSchema = z.object({ productId: objectId });

router.get('/featured', controller.listFeatured);
router.get('/product/:productId', validate(productParamSchema, 'params'), validate(paginationQuerySchema, 'query'), controller.listForProduct);

router.use(authenticate);
router.get('/mine', validate(paginationQuerySchema, 'query'), controller.listMine);
router.get('/owner', authorize('owner'), validate(paginationQuerySchema, 'query'), controller.listForOwner);
router.post('/', validate(createReviewSchema), controller.create);

export default router;
