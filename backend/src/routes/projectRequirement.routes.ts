import { Router } from 'express';
import {
  createProjectRequirement,
  deleteProjectRequirement,
  getRequirementsByUnit,
  markRequirementAsReceived,
  updateProjectRequirement,
} from '../controllers/projectRequirement.controller';

const router = Router();

router.get('/unit/:unitId', getRequirementsByUnit);
router.post('/', createProjectRequirement);
router.put('/:id', updateProjectRequirement);
router.post('/:id/receive', markRequirementAsReceived);
router.delete('/:id', deleteProjectRequirement);

export default router;
