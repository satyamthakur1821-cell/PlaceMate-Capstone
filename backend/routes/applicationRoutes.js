import { Router } from 'express';
import {
  applyToDrive,
  driveApplicants,
  myApplications,
  reminders,
  updateStatus,
} from '../controllers/applicationController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { authorize, protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);
router.get('/reminders', authorize('student'), asyncHandler(reminders));
router.get('/mine', authorize('student'), asyncHandler(myApplications));
router.post('/', authorize('student'), asyncHandler(applyToDrive));
router.get('/drive/:driveId', authorize('placement_officer', 'admin'), asyncHandler(driveApplicants));
router.patch('/:id/status', authorize('placement_officer', 'admin'), asyncHandler(updateStatus));

export default router;
