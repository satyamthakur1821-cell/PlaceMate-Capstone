import { Router } from 'express';
import {
  createProfile,
  getMyProfile,
  getProfileByUser,
  updateProfile,
} from '../controllers/profileController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { authorize, protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);
router.get('/me', authorize('student'), asyncHandler(getMyProfile));
router.post('/', authorize('student'), asyncHandler(createProfile));
router.put('/', authorize('student'), asyncHandler(updateProfile));
router.get('/:userId', authorize('placement_officer', 'admin'), asyncHandler(getProfileByUser));

export default router;
