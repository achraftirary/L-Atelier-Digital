import { Router } from 'express';
import {
  createInventoryItem,
  deleteInventoryItem,
  getAllInventoryItems,
  updateInventoryItem,
} from '../controllers/inventoryItem.controller';

const router = Router();

router.get('/', getAllInventoryItems);
router.post('/', createInventoryItem);
router.put('/:id', updateInventoryItem);
router.delete('/:id', deleteInventoryItem);

export default router;
