import { Router } from 'express';
import { z } from 'zod';
import * as controller from '../controllers/wishlistController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { objectId } from '../validators/commonValidators.js';
import { paginationQuerySchema } from '../validators/reviewValidators.js';

const router = Router();
const paramSchema = z.object({ productId: objectId });

router.use(authenticate);
router.get('/', validate(paginationQuerySchema, 'query'), controller.list);
router.get('/ids', controller.ids);
router.post('/:productId', validate(paramSchema, 'params'), controller.add);
router.delete('/:productId', validate(paramSchema, 'params'), controller.remove);

export default router;
