import express from 'express';
import {
  getAIInsights,
  getAIRecommendedBudget,
  chatWithAIAssistant,
} from '../controllers/aiController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/insights', getAIInsights);
router.post('/recommend-budget', getAIRecommendedBudget);
router.post('/chat', chatWithAIAssistant);

export default router;
