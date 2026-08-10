import express from 'express';
import { exportCSVReport, exportPDFReport } from '../controllers/reportController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/csv', exportCSVReport);
router.get('/pdf', exportPDFReport);

export default router;
