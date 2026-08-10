import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import authRoutes from './routes/authRoutes.js';
import incomeRoutes from './routes/incomeRoutes.js';
import expenseRoutes from './routes/expenseRoutes.js';
import budgetRoutes from './routes/budgetRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import reportRoutes from './routes/reportRoutes.js';

const app = express();

// Global Middleware Config
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));

if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Base Route / Health Check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Server is healthy and running',
    timestamp: new Date(),
  });
});

// Auth Routes API mapping
app.use('/api/v1/auth', authRoutes);

// Income Routes API mapping
app.use('/api/v1/incomes', incomeRoutes);

// Expense Routes API mapping
app.use('/api/v1/expenses', expenseRoutes);

// Budget Routes API mapping
app.use('/api/v1/budgets', budgetRoutes);

// Analytics Routes API mapping
app.use('/api/v1/analytics', analyticsRoutes);

// AI Assistant Routes mapping
app.use('/api/v1/ai', aiRoutes);

// Report & Export Routes mapping
app.use('/api/v1/reports', reportRoutes);

// Global 404 Route handler
app.use('*', (req, res) => {
  res.status(404).json({
    status: 'fail',
    message: `Route ${req.originalUrl} not found`,
  });
});

// Global Error Handler Middleware
app.use((err, req, res, _next) => {
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    status: 'error',
    message: err.message || 'Internal Server Error',
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });
});

export default app;
