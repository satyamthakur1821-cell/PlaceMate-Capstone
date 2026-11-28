import { Router } from 'express';
import { login, logout, me, refresh, register } from '../controllers/authController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.post('/register', asyncHandler(register));
router.post('/login', asyncHandler(login));
router.post('/refresh', asyncHandler(refresh));
router.post('/logout', protect, asyncHandler(logout));
router.get('/me', protect, asyncHandler(me));

export default router;
