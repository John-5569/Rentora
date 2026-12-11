import { Router } from 'express';
import * as productController from '../controllers/productController.js';
import * as adminController from '../controllers/adminController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validators/commonValidators.js';
import { adminProductsSchema, moderationSchema } from '../validators/productValidators.js';
import {
  adminBookingsQuerySchema,
  adminDisputesQuerySchema,
  adminReportsQuerySchema,
  adminUsersQuerySchema,
  resolveDisputeSchema,
  reviewReportSchema,
  updateUserStatusSchema,
  verifyOwnerSchema
} from '../validators/adminValidators.js';

const router = Router();

router.use(authenticate, authorize('admin'));

router.get('/stats', adminController.stats);
router.get('/users', validate(adminUsersQuerySchema, 'query'), adminController.listUsers);
router.patch('/users/:id/status', validate(idParamSchema, 'params'), validate(updateUserStatusSchema), adminController.updateUserStatus);
router.patch('/users/:id/verify-owner', validate(idParamSchema, 'params'), validate(verifyOwnerSchema), adminController.verifyOwner);
router.get('/products', validate(adminProductsSchema, 'query'), productController.listForModeration);
router.patch('/products/:id/status', validate(idParamSchema, 'params'), validate(moderationSchema), productController.moderate);
router.get('/bookings', validate(adminBookingsQuerySchema, 'query'), adminController.listBookings);
router.get('/disputes', validate(adminDisputesQuerySchema, 'query'), adminController.listDisputes);
router.patch('/disputes/:id', validate(idParamSchema, 'params'), validate(resolveDisputeSchema), adminController.resolveDispute);
router.get('/reports', validate(adminReportsQuerySchema, 'query'), adminController.listReports);
router.patch('/reports/:id', validate(idParamSchema, 'params'), validate(reviewReportSchema), adminController.reviewReport);

export default router;
