import express from 'express';
import {
  createExpense,
  getExpenses,
  updateExpense,
  deleteExpense,
  getExpenseSummary,
} from '../controllers/expenseController.js';
import { protect } from '../middleware/authMiddleware.js';
import { expenseValidationRules, validateFields } from '../middleware/validatorMiddleware.js';
import upload from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/summary', getExpenseSummary);

router.route('/')
  .get(getExpenses)
  .post(
    upload.single('receipt'),
    expenseValidationRules,
    validateFields,
    createExpense
  );

router.route('/:id')
  .put(
    upload.single('receipt'),
    expenseValidationRules,
    validateFields,
    updateExpense
  )
  .delete(deleteExpense);

// Multer error handler (file too large, invalid type, etc.)
router.use((err, req, res, next) => {
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      status: 'fail',
      message: 'File too large. Maximum size is 5 MB.',
    });
  }
  if (err.message && err.message.includes('Invalid file type')) {
    return res.status(400).json({
      status: 'fail',
      message: err.message,
    });
  }
  next(err);
});

export default router;
