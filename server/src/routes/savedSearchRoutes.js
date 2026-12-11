import { Router } from 'express';
import { z } from 'zod';
import { SavedSearch } from '../models/SavedSearch.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { ApiError } from '../utils/ApiError.js';
import { idParamSchema } from '../validators/commonValidators.js';

const router = Router();

const createSavedSearchSchema = z.object({
  name: z.string().trim().min(2).max(80),
  filters: z.record(z.union([z.string(), z.number(), z.boolean()]))
});

router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const searches = await SavedSearch.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(20);
    sendSuccess(res, { savedSearches: searches });
  })
);

router.post(
  '/',
  validate(createSavedSearchSchema),
  asyncHandler(async (req, res) => {
    const savedSearch = await SavedSearch.create({
      user: req.user._id,
      name: req.body.name,
      filters: req.body.filters
    });
    sendSuccess(res, { savedSearch }, 'Search saved', 201);
  })
);

router.delete(
  '/:id',
  validate(idParamSchema, 'params'),
  asyncHandler(async (req, res) => {
    const deleted = await SavedSearch.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!deleted) throw ApiError.notFound('Saved search not found');
    sendSuccess(res, null, 'Saved search removed');
  })
);

export default router;
