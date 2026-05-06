import { Router } from 'express';
import {
  createDebitSheet,
  deleteDebitSheet,
  getDebitSheetsByUnit,
  updateDebitSheet,
} from '../controllers/debitSheet.controller';

const router = Router();

router.get('/unit/:unitId', getDebitSheetsByUnit);
router.post('/', createDebitSheet);
router.put('/:id', updateDebitSheet);
router.delete('/:id', deleteDebitSheet);

export default router;
