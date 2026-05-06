import { Router } from 'express';
import {
  getAllUnits,
  getUnitById,
  createUnit,
  updateUnit,
  deleteUnit,
  generateUnitReport,
  generateUnitReportExcelController,
  sendUnitReportByEmailController,
} from '../controllers/unit.controller';
import { getProductionItemsByUnit } from '../controllers/productionItem.controller';
import { createUnitObservation, getObservationsByUnit } from '../controllers/observation.controller';

const router = Router();

// Routes pour les unités
router.get('/', getAllUnits);
router.get('/:id', getUnitById);
router.post('/', createUnit);
router.put('/:id', updateUnit);
router.delete('/:id', deleteUnit);

// Route pour obtenir les items de production d'une unité
router.get('/:unitId/production-items', getProductionItemsByUnit);

// Routes pour preuve de pose / observations unite
router.get('/:unitId/observations', getObservationsByUnit);
router.post('/:unitId/observations', createUnitObservation);

// Route pour générer le rapport PDF d'une unité
router.get('/:id/report', generateUnitReport);

// Route pour générer le rapport Excel d'une unité
router.get('/:id/report-excel', generateUnitReportExcelController);

// Route pour envoyer le rapport par email
router.post('/:id/send-report-email', sendUnitReportByEmailController);

export default router;
