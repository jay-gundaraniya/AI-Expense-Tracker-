import Budget from '../models/Budget.js';
import Expense from '../models/Expense.js';

/**
 * @desc    Get or initialize budget for a specific month and year
 * @route   GET /api/v1/budgets
 * @access  Protected
 */
export const getBudget = async (req, res) => {
  try {
    const today = new Date();
    const month = parseInt(req.query.month || today.getMonth() + 1, 10);
    const year = parseInt(req.query.year || today.getFullYear(), 10);

    let budget = await Budget.findOne({ user: req.user.id, month, year });

    // If no budget exists, return empty structure instead of failing
    if (!budget) {
      budget = {
        totalBudget: 0,
        categoryBudgets: [],
        month,
        year,
      };
    }

    // Fetch actual expenses for the month to calculate usage details
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0, 23, 59, 59, 999);

    const expenses = await Expense.aggregate([
      {
        $match: {
          user: req.user._id,
          date: { $gte: start, $lte: end },
        },
      },
      {
        $group: {
          _id: '$category',
          totalSpent: { $sum: '$amount' },
        },
      },
    ]);

    const totalSpent = expenses.reduce((sum, item) => sum + item.totalSpent, 0);

    // Map spendings to category budgets
    const categorySpendMap = expenses.reduce((map, item) => {
      map[item._id] = item.totalSpent;
      return map;
    }, {});

    const budgetsWithSpent = (budget.categoryBudgets || []).map((cb) => {
      const plainCb = cb.toObject ? cb.toObject() : cb;
      return {
        ...plainCb,
        spent: categorySpendMap[cb.category] || 0,
      };
    });

    res.status(200).json({
      status: 'success',
      data: {
        totalBudget: budget.totalBudget || 0,
        totalSpent,
        month,
        year,
        categoryBudgets: budgetsWithSpent,
        expensesSummary: expenses.map(e => ({ category: e._id, spent: e.totalSpent })),
      },
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

/**
 * @desc    Upsert monthly and category budgets
 * @route   POST /api/v1/budgets
 * @access  Protected
 */
export const updateBudget = async (req, res) => {
  try {
    const { month, year, totalBudget, categoryBudgets } = req.body;

    const budget = await Budget.findOneAndUpdate(
      { user: req.user.id, month, year },
      {
        totalBudget,
        categoryBudgets,
      },
      { new: true, upsert: true, runValidators: true }
    );

    res.status(200).json({
      status: 'success',
      data: { budget },
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};
