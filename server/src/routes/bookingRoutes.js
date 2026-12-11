import { Router } from 'express';
import * as controller from '../controllers/bookingController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validators/commonValidators.js';
import {
  cancelBookingSchema,
  createBookingSchema,
  handoverBookingSchema,
  listBookingsSchema,
  quoteSchema,
  rejectBookingSchema
} from '../validators/bookingValidators.js';

const router = Router();

router.post('/quote', validate(quoteSchema), controller.quote);
router.use(authenticate);

router.get('/mine', validate(listBookingsSchema, 'query'), controller.listMine);
router.get('/owner', authorize('owner'), validate(listBookingsSchema, 'query'), controller.listOwner);
router.post('/', validate(createBookingSchema), controller.create);
router.get('/:id', validate(idParamSchema, 'params'), controller.getOne);
router.patch('/:id/approve', authorize('owner'), validate(idParamSchema, 'params'), controller.approve);
router.patch('/:id/reject', authorize('owner'), validate(idParamSchema, 'params'), validate(rejectBookingSchema), controller.reject);
router.patch('/:id/handover', authorize('owner'), validate(idParamSchema, 'params'), validate(handoverBookingSchema), controller.handover);
router.patch('/:id/return', authorize('owner'), validate(idParamSchema, 'params'), validate(handoverBookingSchema), controller.completeReturn);
router.patch('/:id/cancel', validate(idParamSchema, 'params'), validate(cancelBookingSchema), controller.cancel);

export default router;
