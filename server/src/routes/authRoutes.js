import express from 'express';
import {
  registerUser,
  loginUser,
  logoutUser,
  getCurrentUser,
  updateUserProfile,
  changeUserPassword,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import {
  registerValidationRules,
  loginValidationRules,
  updateProfileValidationRules,
  changePasswordValidationRules,
  validateFields,
} from '../middleware/validatorMiddleware.js';

const router = express.Router();

// Public routes
router.post('/register', registerValidationRules, validateFields, registerUser);
router.post('/login', loginValidationRules, validateFields, loginUser);

// Protected routes
router.post('/logout', protect, logoutUser);
router.get('/me', protect, getCurrentUser);
router.put('/profile', protect, updateProfileValidationRules, validateFields, updateUserProfile);
router.put('/change-password', protect, changePasswordValidationRules, validateFields, changeUserPassword);

export default router;
