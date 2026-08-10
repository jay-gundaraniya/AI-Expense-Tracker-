import Groq from 'groq-sdk';
import Expense from '../models/Expense.js';
import Income from '../models/Income.js';

// Initialize the Groq API client lazily to avoid import-time errors when env variables aren't loaded yet
let groqInstance;
const getGroqClient = () => {
  if (!groqInstance) {
    groqInstance = new Groq({ apiKey: process.env.GROQ_API_KEY });
  }
  return groqInstance;
};
const DEFAULT_MODEL = 'llama-3.3-70b-versatile';

/**
 * @desc    Analyze user expenses and return spending habits, insights, and recommendations
 * @route   GET /api/v1/ai/insights
 * @access  Protected
 */
export const getAIInsights = async (req, res) => {
  try {
    const userId = req.user.id;

    // Retrieve last 100 expenses to build context
    const expenses = await Expense.find({ user: userId })
      .sort({ date: -1 })
      .limit(100);

    if (expenses.length === 0) {
      return res.status(200).json({
        status: 'success',
        data: {
          spendingHabits: ['No expense records found yet. Start adding expenses to generate AI insights!'],
          highestCategory: 'N/A',
          savingSuggestions: ['Add expenses to get savings suggestions.'],
          budgetImprovement: ['Set up budgets to analyze improvement options.'],
        },
      });
    }

    // Format expenses for prompt injection
    const formattedExpenses = expenses.map((e) => ({
      amount: e.amount,
      category: e.category,
      paymentMethod: e.paymentMethod,
      description: e.description,
      date: e.date.toISOString().split('T')[0],
    }));

    const prompt = `
You are a professional financial advisor. Analyze the following user expenses and return a structured JSON response.
Expenses: ${JSON.stringify(formattedExpenses)}

Your response MUST match this exact JSON schema:
{
  "spendingHabits": ["Short, concise, meaningful bullet point 1 (max 15 words) analyzing their spending patterns", "Short, concise, meaningful bullet point 2", "Short, concise, meaningful bullet point 3"],
  "highestCategory": "Name of the highest spending category based on total sum",
  "savingSuggestions": ["Actionable saving tip 1 (max 15 words)", "Actionable saving tip 2", "Actionable saving tip 3"],
  "budgetImprovement": ["Clear, bulleted recommendation 1 (max 15 words) on how they can optimize their budget limits", "Clear, bulleted recommendation 2"]
}
`;

    const chatCompletion = await getGroqClient().chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: DEFAULT_MODEL,
      response_format: { type: 'json_object' },
    });
    const textResponse = chatCompletion.choices[0].message.content.trim();
    
    // Parse response cleanly
    let parsedData;
    try {
      parsedData = JSON.parse(textResponse);
    } catch {
      // Fallback cleaner in case model wraps with markdown block
      const cleanJson = textResponse.replace(/^```json\s*/i, '').replace(/```$/, '').trim();
      parsedData = JSON.parse(cleanJson);
    }

    res.status(200).json({
      status: 'success',
      data: parsedData,
    });
  } catch (error) {
    console.error('Groq Insights Error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

/**
 * @desc    Recommend category budget limits based on monthly income and savings target goals
 * @route   POST /api/v1/ai/recommend-budget
 * @access  Protected
 */
export const getAIRecommendedBudget = async (req, res) => {
  try {
    const { income, savingsGoal } = req.body;

    if (!income || income <= 0) {
      return res.status(400).json({ status: 'fail', message: 'Please provide a valid monthly income.' });
    }

    const targetSavings = savingsGoal || 0;
    const disposableIncome = income - targetSavings;

    if (disposableIncome < 0) {
      return res.status(400).json({
        status: 'fail',
        message: 'Savings goal exceeds monthly income. Please adjust targets.',
      });
    }

    const prompt = `
You are a financial advisor. Create a recommended monthly budget allocation based on the following input parameters:
Monthly Income: ₹${income}
Target Monthly Savings Goal: ₹${savingsGoal}
Available Budget for Expenses: ₹${disposableIncome}

Pre-defined Expense Categories available in our app:
["Food", "Shopping", "Travel", "Rent", "Bills", "Fuel", "Medical", "Entertainment", "Education", "Investment", "Others"]

Your response MUST map the available budget of ₹${disposableIncome} among categories and return a structured JSON response matching this schema:
{
  "totalBudget": ${disposableIncome},
  "categoryBudgets": [
    { "category": "Food", "limit": 150 },
    ...
  ]
}

Make sure the sum of all "limit" values in categoryBudgets is exactly equal to ${disposableIncome}.
`;

    const chatCompletion = await getGroqClient().chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: DEFAULT_MODEL,
      response_format: { type: 'json_object' },
    });
    const textResponse = chatCompletion.choices[0].message.content.trim();

    let parsedData;
    try {
      parsedData = JSON.parse(textResponse);
    } catch {
      const cleanJson = textResponse.replace(/^```json\s*/i, '').replace(/```$/, '').trim();
      parsedData = JSON.parse(cleanJson);
    }

    res.status(200).json({
      status: 'success',
      data: parsedData,
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

/**
 * @desc    AI Financial Chat Assistant answering questions based on user expense history
 * @route   POST /api/v1/ai/chat
 * @access  Protected
 */
export const chatWithAIAssistant = async (req, res) => {
  try {
    const { message, chatHistory } = req.body;
    const userId = req.user.id;

    if (!message) {
      return res.status(400).json({ status: 'fail', message: 'Please provide a message.' });
    }

    // Fetch user context: incomes and expenses
    const [expenses, incomes] = await Promise.all([
      Expense.find({ user: userId }).sort({ date: -1 }).limit(100),
      Income.find({ user: userId }).sort({ date: -1 }).limit(100),
    ]);

    const expenseContext = expenses.map(e => `${e.date.toISOString().split('T')[0]}: ${e.category} - ₹${e.amount} (${e.description || 'no desc'})`).join('\n');
    const incomeContext = incomes.map(i => `${i.date.toISOString().split('T')[0]}: ${i.source} - ₹${i.amount} (${i.description || 'no desc'})`).join('\n');

    // Build chat context
    const contextPrompt = `
You are the AI Financial Assistant for the AI Expense Tracker app.
You help users analyze their budget, track records, and offer savings advice based on their transaction history.

User Transaction History:
---
INCOME RECORDS (Last 100):
${incomeContext || 'No income records.'}

EXPENSE RECORDS (Last 100):
${expenseContext || 'No expense records.'}
---

Be concise, supportive, and professional. Only answer questions related to personal finance, budgeting, and their transaction data. If they ask about unrelated topics, politely redirect them back to their finances.

Conversation History:
${(chatHistory || []).map(h => `${h.role === 'user' ? 'User' : 'Assistant'}: ${h.text}`).join('\n')}

User: ${message}
Assistant:`;

    const chatCompletion = await getGroqClient().chat.completions.create({
      messages: [{ role: 'user', content: contextPrompt }],
      model: DEFAULT_MODEL,
    });
    const reply = chatCompletion.choices[0].message.content.trim();

    res.status(200).json({
      status: 'success',
      data: { reply },
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};
