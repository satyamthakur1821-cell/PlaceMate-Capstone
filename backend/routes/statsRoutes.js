import { Router } from 'express';
import { branchStats, overview } from '../controllers/statsController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { authorize, protect } from '../middleware/auth.js';

const router = Router();

router.use(protect, authorize('admin'));
router.get('/overview', asyncHandler(overview));
router.get('/branches', asyncHandler(branchStats));

export default router;
