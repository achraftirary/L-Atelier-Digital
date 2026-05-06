import { Router } from 'express';
import {
  getAllProductionItems,
  getProductionItemById,
  createProductionItem,
  updateProductionItem,
  updateProductionItemStatus,
  deleteProductionItem,
} from '../controllers/productionItem.controller';
import {
  createObservation,
  deleteObservation,
  getObservationsByProductionItem,
} from '../controllers/observation.controller';

const router = Router();

// Routes pour les items de production
router.get('/', getAllProductionItems);
router.get('/:id', getProductionItemById);
router.post('/', createProductionItem);
router.put('/:id', updateProductionItem);
router.patch('/:id/status', updateProductionItemStatus); // Route spéciale pour drag & drop
router.delete('/:id', deleteProductionItem);

// Observations multimedia
router.get('/:itemId/observations', getObservationsByProductionItem);
router.post('/:itemId/observations', createObservation);
router.delete('/observations/:id', deleteObservation);

export default router;
