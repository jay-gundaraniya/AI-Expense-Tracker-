import Income from '../models/Income.js';
import Expense from '../models/Expense.js';

/**
 * @desc    Get dashboard charts and analytics data
 * @route   GET /api/v1/analytics/dashboard
 * @access  Protected
 */
export const getDashboardAnalytics = async (req, res) => {
  try {
    const userId = req.user._id;
    const today = new Date();
    
    // Calculate date 6 months ago (first day of that month)
    const sixMonthsAgo = new Date(today.getFullYear(), today.getMonth() - 5, 1);

    // 1. Fetch Income monthly group
    const incomeTrend = await Income.aggregate([
      {
        $match: {
          user: userId,
          date: { $gte: sixMonthsAgo },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$date' },
            month: { $month: '$date' },
          },
          total: { $sum: '$amount' },
        },
      },
    ]);

    // 2. Fetch Expense monthly group
    const expenseTrend = await Expense.aggregate([
      {
        $match: {
          user: userId,
          date: { $gte: sixMonthsAgo },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$date' },
            month: { $month: '$date' },
          },
          total: { $sum: '$amount' },
        },
      },
    ]);

    // 3. Fetch Category breakdown for expenses
    const categoryBreakdown = await Expense.aggregate([
      {
        $match: {
          user: userId,
        },
      },
      {
        $group: {
          _id: '$category',
          value: { $sum: '$amount' },
        },
      },
      {
        $project: {
          _id: 0,
          name: '$_id',
          value: 1,
        },
      },
    ]);

    // Generate monthly slots (last 6 months)
    const trendData = [];
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const y = d.getFullYear();
      const m = d.getMonth() + 1; // 1-indexed

      const incMatch = incomeTrend.find((item) => item._id.year === y && item._id.month === m);
      const expMatch = expenseTrend.find((item) => item._id.year === y && item._id.month === m);

      trendData.push({
        name: `${monthNames[d.getMonth()]} ${y}`,
        income: incMatch ? incMatch.total : 0,
        expense: expMatch ? expMatch.total : 0,
      });
    }

    res.status(200).json({
      status: 'success',
      data: {
        trend: trendData,
        categories: categoryBreakdown,
      },
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};
