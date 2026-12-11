import { Router } from 'express';
import * as controller from '../controllers/categoryController.js';
import { authenticate, authorize, optionalAuthenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validators/commonValidators.js';
import { createCategorySchema, updateCategorySchema } from '../validators/categoryValidators.js';

const router = Router();

router.get('/', optionalAuthenticate, controller.list);
router.get('/:idOrSlug', controller.getOne);
router.post('/', authenticate, authorize('admin'), validate(createCategorySchema), controller.create);
router.patch('/:id', authenticate, authorize('admin'), validate(idParamSchema, 'params'), validate(updateCategorySchema), controller.update);
router.delete('/:id', authenticate, authorize('admin'), validate(idParamSchema, 'params'), controller.remove);

export default router;
