import { Router } from 'express';
import {
  createMaterial,
  deleteMaterial,
  getAllMaterials,
  updateMaterial,
} from '../controllers/material.controller';

const router = Router();

router.get('/', getAllMaterials);
router.post('/', createMaterial);
router.put('/:id', updateMaterial);
router.delete('/:id', deleteMaterial);

export default router;
