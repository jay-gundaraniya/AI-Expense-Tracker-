import mongoose from 'mongoose';

const EXPENSE_CATEGORIES = [
  'Food',
  'Shopping',
  'Travel',
  'Rent',
  'Bills',
  'Fuel',
  'Medical',
  'Entertainment',
  'Education',
  'Investment',
  'Others',
];

const expenseSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than 0'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: EXPENSE_CATEGORIES,
        message: '{VALUE} is not a valid category',
      },
    },
    paymentMethod: {
      type: String,
      required: [true, 'Payment method is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
      default: Date.now,
    },
    receiptUrl: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

export { EXPENSE_CATEGORIES };

const Expense = mongoose.model('Expense', expenseSchema);

export default Expense;
