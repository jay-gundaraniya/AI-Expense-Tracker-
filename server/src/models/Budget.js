import mongoose from 'mongoose';
import { EXPENSE_CATEGORIES } from './Expense.js';

const budgetSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    month: {
      type: Number, // 1-12
      required: [true, 'Month is required'],
      min: 1,
      max: 12,
    },
    year: {
      type: Number,
      required: [true, 'Year is required'],
    },
    totalBudget: {
      type: Number,
      required: [true, 'Total budget limit is required'],
      min: [0, 'Total budget must be positive'],
    },
    categoryBudgets: [
      {
        category: {
          type: String,
          required: true,
          enum: EXPENSE_CATEGORIES,
        },
        limit: {
          type: Number,
          required: true,
          min: [0, 'Limit must be positive'],
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Enforce unique budget per user per month/year
budgetSchema.index({ user: 1, month: 1, year: 1 }, { unique: true });

const Budget = mongoose.model('Budget', budgetSchema);

export default Budget;
