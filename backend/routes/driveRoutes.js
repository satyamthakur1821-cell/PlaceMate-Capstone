import { Router } from 'express';
import {
  createDrive,
  deleteDrive,
  getDrive,
  listDrives,
  updateDrive,
} from '../controllers/driveController.js';
import { eligibleDrives } from '../controllers/applicationController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { authorize, protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);
router.get('/', asyncHandler(listDrives));
router.get('/eligible', authorize('student'), asyncHandler(eligibleDrives));
router.get('/:id', asyncHandler(getDrive));
router.post('/', authorize('placement_officer', 'admin'), asyncHandler(createDrive));
router.put('/:id', authorize('placement_officer', 'admin'), asyncHandler(updateDrive));
router.delete('/:id', authorize('placement_officer', 'admin'), asyncHandler(deleteDrive));

export default router;
