import express from 'express';
import {
  createIncome,
  getIncomes,
  updateIncome,
  deleteIncome,
  getIncomeSummary,
} from '../controllers/incomeController.js';
import { protect } from '../middleware/authMiddleware.js';
import { incomeValidationRules, validateFields } from '../middleware/validatorMiddleware.js';

const router = express.Router();

// Apply route protection to all income endpoints
router.use(protect);

router.get('/summary', getIncomeSummary);

router.route('/')
  .get(getIncomes)
  .post(incomeValidationRules, validateFields, createIncome);

router.route('/:id')
  .put(incomeValidationRules, validateFields, updateIncome)
  .delete(deleteIncome);

export default router;
