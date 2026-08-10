import Income from '../models/Income.js';

/**
 * @desc    Create a new income transaction
 * @route   POST /api/v1/incomes
 * @access  Protected
 */
export const createIncome = async (req, res) => {
  try {
    const { amount, source, description, date } = req.body;

    const income = await Income.create({
      user: req.user.id,
      amount,
      source,
      description,
      date,
    });

    res.status(217).json({
      status: 'success',
      data: {
        income,
      },
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error.message,
    });
  }
};

export const getIncomes = async (req, res) => {
  try {
    const { search, startDate, endDate, minAmount, maxAmount, sortBy = 'date', sortOrder = 'desc', page = 1, limit = 10 } = req.query;

    const filter = { user: req.user.id };

    if (search) {
      filter.$or = [
        { source: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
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

    // Sorting Map
    const sort = {};
    if (sortBy === 'amount') {
      sort.amount = sortOrder === 'asc' ? 1 : -1;
    } else if (sortBy === 'source') {
      sort.source = sortOrder === 'asc' ? 1 : -1;
    } else {
      sort.date = sortOrder === 'asc' ? 1 : -1;
    }
    // Secondary sort to stabilize output
    sort.createdAt = -1;

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const incomes = await Income.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limitNum);

    const total = await Income.countDocuments(filter);

    res.status(200).json({
      status: 'success',
      results: incomes.length,
      pagination: {
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum),
        limit: limitNum,
      },
      data: { incomes },
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

/**
 * @desc    Update an income transaction
 * @route   PUT /api/v1/incomes/:id
 * @access  Protected
 */
export const updateIncome = async (req, res) => {
  try {
    const { amount, source, description, date } = req.body;

    let income = await Income.findOne({ _id: req.params.id, user: req.user.id });

    if (!income) {
      return res.status(404).json({
        status: 'fail',
        message: 'Income record not found or unauthorized access.',
      });
    }

    income = await Income.findByIdAndUpdate(
      req.params.id,
      { amount, source, description, date },
      { new: true, runValidators: true }
    );

    res.status(200).json({
      status: 'success',
      data: {
        income,
      },
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error.message,
    });
  }
};

/**
 * @desc    Delete an income transaction
 * @route   DELETE /api/v1/incomes/:id
 * @access  Protected
 */
export const deleteIncome = async (req, res) => {
  try {
    const income = await Income.findOneAndDelete({ _id: req.params.id, user: req.user.id });

    if (!income) {
      return res.status(404).json({
        status: 'fail',
        message: 'Income record not found or unauthorized access.',
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'Income record deleted successfully.',
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error.message,
    });
  }
};

/**
 * @desc    Get aggregate income summary for dashboard cards
 * @route   GET /api/v1/incomes/summary
 * @access  Protected
 */
export const getIncomeSummary = async (req, res) => {
  try {
    const summary = await Income.aggregate([
      { $match: { user: req.user._id } },
      {
        $group: {
          _id: null,
          totalIncome: { $sum: '$amount' },
        },
      },
    ]);

    const totalIncome = summary.length > 0 ? summary[0].totalIncome : 0;

    res.status(200).json({
      status: 'success',
      data: {
        totalIncome,
        totalExpense: 0, // Placeholder for future expenses
        balance: totalIncome, // Balance = Income - Expense (Expense = 0 for now)
      },
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error.message,
    });
  }
};
