import { Router } from 'express';
import { z } from 'zod';
import * as controller from '../controllers/productController.js';
import { authenticate, authorize, optionalAuthenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { uploadProductImages } from '../middleware/upload.js';
import { idParamSchema, objectId } from '../validators/commonValidators.js';
import { blockedDatesSchema } from '../validators/bookingValidators.js';
import { createReportSchema } from '../validators/disputeValidators.js';
import {
  createProductSchema,
  myProductsSchema,
  searchProductsSchema,
  updateProductSchema
} from '../validators/productValidators.js';

const router = Router();
const blockParamSchema = z.object({ id: objectId, blockId: objectId });

router.get('/', validate(searchProductsSchema, 'query'), controller.search);
router.get('/mine', authenticate, authorize('owner'), validate(myProductsSchema, 'query'), controller.listMine);
router.get('/:id/availability', validate(idParamSchema, 'params'), controller.availability);
router.get('/:id', optionalAuthenticate, validate(idParamSchema, 'params'), controller.getOne);
router.post('/', authenticate, authorize('owner'), validate(createProductSchema), controller.create);
router.patch('/:id', authenticate, authorize('owner', 'admin'), validate(idParamSchema, 'params'), validate(updateProductSchema), controller.update);
router.delete('/:id', authenticate, authorize('owner', 'admin'), validate(idParamSchema, 'params'), controller.remove);
router.post('/:id/images', authenticate, authorize('owner', 'admin'), validate(idParamSchema, 'params'), uploadProductImages, controller.addImages);
router.delete('/:id/images', authenticate, authorize('owner', 'admin'), validate(idParamSchema, 'params'), controller.removeImage);
router.post('/:id/blocked-dates', authenticate, authorize('owner', 'admin'), validate(idParamSchema, 'params'), validate(blockedDatesSchema), controller.addBlockedDates);
router.delete('/:id/blocked-dates/:blockId', authenticate, authorize('owner', 'admin'), validate(blockParamSchema, 'params'), controller.removeBlockedDates);
router.post('/:id/report', authenticate, validate(idParamSchema, 'params'), validate(createReportSchema), controller.report);

export default router;
