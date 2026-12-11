import { Router } from 'express';
import * as controller from '../controllers/paymentController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validators/commonValidators.js';
import {
  confirmMockPaymentSchema,
  createPaymentIntentSchema,
  listPaymentsSchema,
  refundPaymentSchema
} from '../validators/paymentValidators.js';

const router = Router();

router.post('/webhook', controller.webhook);
router.get('/config', controller.getConfig);

router.use(authenticate);
router.get('/mine', validate(listPaymentsSchema, 'query'), controller.listMine);
router.post('/intent', validate(createPaymentIntentSchema), controller.createIntent);
router.post('/confirm-mock', validate(confirmMockPaymentSchema), controller.confirmMock);
router.post('/:id/refund', authorize('admin'), validate(idParamSchema, 'params'), validate(refundPaymentSchema), controller.refund);

export default router;
