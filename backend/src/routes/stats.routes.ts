import { Router } from 'express';
import { getEfficiencyStats, getLogisticsStats, getPredictionsStats, getIntelligenceStats } from '../controllers/stats.controller';

const router = Router();

router.get('/efficiency', getEfficiencyStats);
router.get('/logistics', getLogisticsStats);
router.get('/predictions', getPredictionsStats);
router.get('/intelligence', getIntelligenceStats);

export default router;
