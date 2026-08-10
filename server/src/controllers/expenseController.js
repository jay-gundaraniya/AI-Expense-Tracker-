import Expense from '../models/Expense.js';
import { uploadToS3, deleteFromS3 } from '../utils/s3Upload.js';

/**
 * @desc    Create a new expense transaction (with optional receipt upload)
 * @route   POST /api/v1/expenses
 * @access  Protected
 */
export const createExpense = async (req, res) => {
  try {
    const { amount, category, paymentMethod, description, date } = req.body;

    let receiptUrl = null;

    // If a file was uploaded via multer, push it to S3
    if (req.file) {
      receiptUrl = await uploadToS3(
        req.file.buffer,
        req.file.originalname,
        req.file.mimetype,
        'receipts'
      );
    }

    const expense = await Expense.create({
      user: req.user.id,
      amount,
      category,
      paymentMethod,
      description,
      date,
      receiptUrl,
    });

    res.status(201).json({
      status: 'success',
      data: { expense },
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

export const getExpenses = async (req, res) => {
  try {
    const { search, category, startDate, endDate, minAmount, maxAmount, paymentMethod, sortBy = 'date', sortOrder = 'desc', page = 1, limit = 10 } = req.query;

    const filter = { user: req.user.id };

    if (search) {
      filter.$or = [
        { description: { $regex: search, $options: 'i' } },
        { paymentMethod: { $regex: search, $options: 'i' } },
      ];
    }

    if (category) {
      filter.category = category;
    }

    if (paymentMethod) {
      filter.paymentMethod = { $regex: paymentMethod, $options: 'i' };
    }

    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.date.$lte = end;
      }
    }

    if (minAmount || maxAmount) {
      filter.amount = {};
      if (minAmount) filter.amount.$gte = parseFloat(minAmount);
      if (maxAmount) filter.amount.$lte = parseFloat(maxAmount);
    }

    // Sorting Configuration
    const sort = {};
    if (sortBy === 'amount') {
      sort.amount = sortOrder === 'asc' ? 1 : -1;
    } else if (sortBy === 'category') {
      sort.category = sortOrder === 'asc' ? 1 : -1;
    } else if (sortBy === 'paymentMethod') {
      sort.paymentMethod = sortOrder === 'asc' ? 1 : -1;
    } else {
      sort.date = sortOrder === 'asc' ? 1 : -1;
    }
    sort.createdAt = -1;

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const expenses = await Expense.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limitNum);

    const total = await Expense.countDocuments(filter);

    res.status(200).json({
      status: 'success',
      results: expenses.length,
      pagination: {
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum),
        limit: limitNum,
      },
      data: { expenses },
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

/**
 * @desc    Update an expense transaction (with optional receipt replacement)
 * @route   PUT /api/v1/expenses/:id
 * @access  Protected
 */
export const updateExpense = async (req, res) => {
  try {
    const { amount, category, paymentMethod, description, date } = req.body;

    let expense = await Expense.findOne({ _id: req.params.id, user: req.user.id });
    if (!expense) {
      return res.status(404).json({ status: 'fail', message: 'Expense not found or unauthorized.' });
    }

    const updateData = { amount, category, paymentMethod, description, date };

    // If a new receipt is uploaded, delete old one from S3 and upload new one
    if (req.file) {
      if (expense.receiptUrl) {
        await deleteFromS3(expense.receiptUrl);
      }
      updateData.receiptUrl = await uploadToS3(
        req.file.buffer,
        req.file.originalname,
        req.file.mimetype,
        'receipts'
      );
    }

    // If the client explicitly wants to remove the receipt
    if (req.body.removeReceipt === 'true' && !req.file) {
      if (expense.receiptUrl) {
        await deleteFromS3(expense.receiptUrl);
      }
      updateData.receiptUrl = null;
    }

    expense = await Expense.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    );

    res.status(200).json({ status: 'success', data: { expense } });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

/**
 * @desc    Delete an expense transaction (also cleans up receipt from S3)
 * @route   DELETE /api/v1/expenses/:id
 * @access  Protected
 */
export const deleteExpense = async (req, res) => {
  try {
    const expense = await Expense.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!expense) {
      return res.status(404).json({ status: 'fail', message: 'Expense not found or unauthorized.' });
    }

    // Clean up S3 receipt if it exists
    if (expense.receiptUrl) {
      await deleteFromS3(expense.receiptUrl);
    }

    res.status(200).json({ status: 'success', message: 'Expense deleted successfully.' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

/**
 * @desc    Get aggregate expense summary for dashboard
 * @route   GET /api/v1/expenses/summary
 * @access  Protected
 */
export const getExpenseSummary = async (req, res) => {
  try {
    const summary = await Expense.aggregate([
      { $match: { user: req.user._id } },
      {
        $group: {
          _id: null,
          totalExpense: { $sum: '$amount' },
        },
      },
    ]);

    const totalExpense = summary.length > 0 ? summary[0].totalExpense : 0;

    res.status(200).json({
      status: 'success',
      data: { totalExpense },
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};
